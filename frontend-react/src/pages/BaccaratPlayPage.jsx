import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  Volume2,
  VolumeX,
  MessageSquare,
  BookOpen,
  Crown,
  Users,
  Shield,
  Undo2,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import { api } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { useGameStore } from '../store/useGameStore';
import { connectBaccaratSocket, disconnectBaccaratSocket } from '../ws/stompClient';
import { DealerHandsStage } from '../components/DealerHandsStage/DealerHandsStage';
import { BaccaratBetTable } from '../components/BaccaratBetTable';
import { CHIPS, ChipRack } from '../components/ChipRack';
import { BeadRoadBoard, BigRoadBoard } from '../components/RoadmapsPanel';
import { MyBetsDrawer, PayoutRulesModal, ToastContainer } from '../components/Overlays';
import { formatCredits } from '../utils/baccarat';
import { exitGame, getCurrencySymbol, hasLaunchSession, readLaunchSession } from '../utils/launchSession';
import {
  announceBetPlaced,
  announceBettingOpen,
  announceNoMoreBets,
  announceRoundResult,
  playChipClink,
  playWinChime,
  unlockDealerAudio,
} from '../components/DealerHandsStage/soundEffects';
import baccaratTableBg from '../assets/baccarat-table-bg.webp';

function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  return `bet-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function BaccaratPlayPage() {
  const {
    accessToken,
    user,
    launchSession,
    setAuth,
    setLaunchSession,
    selectedChip,
    setSelectedChip,
    gameState,
    stateReceivedAtMs,
    setGameState,
    setConfig,
    currentBets,
    setCurrentBets,
    upsertBet,
    roadmaps,
    setRoadmaps,
    updateWalletBalance,
    soundEnabled,
    toggleSound,
    wsConnected,
    toasts,
    pushToast,
    dismissToast,
  } = useGameStore();

  const [rulesOpen, setRulesOpen] = useState(false);
  const [myBetsOpen, setMyBetsOpen] = useState(false);
  const [chipFanOpen, setChipFanOpen] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dealtVisibleCount, setDealtVisibleCount] = useState(0);
  const lastAnnouncedPhaseRef = useRef(null);
  const lastAnnouncedResultRoundRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const unlock = () => unlockDealerAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  useEffect(() => {
    const phase = gameState?.phase;
    if (!phase || !gameState?.roundId) return;
    const key = `${gameState.roundId}:${phase}`;
    if (lastAnnouncedPhaseRef.current === key) return;
    lastAnnouncedPhaseRef.current = key;

    if (phase === 'BETTING_OPEN' && gameState?.gameEnabled) {
      announceBettingOpen(soundEnabled);
    } else if (phase === 'BETTING_CLOSED') {
      announceNoMoreBets(soundEnabled);
    }
  }, [gameState?.phase, gameState?.roundId, gameState?.gameEnabled, soundEnabled]);

  const dealSequence = useMemo(() => {
    const pCards = gameState?.playerCards ?? [];
    const bCards = gameState?.bankerCards ?? [];
    const seq = [];
    const maxLen = Math.min(3, Math.max(pCards.length, bCards.length));
    for (let i = 0; i < maxLen; i += 1) {
      if (pCards[i]) seq.push({ side: 'player', card: pCards[i] });
      if (bCards[i]) seq.push({ side: 'banker', card: bCards[i] });
    }
    return seq;
  }, [gameState?.playerCards, gameState?.bankerCards]);

  useEffect(() => {
    if (dealSequence.length === 0) {
      setDealtVisibleCount(0);
      return;
    }
    if (dealtVisibleCount >= dealSequence.length) return;
    const t = setTimeout(() => setDealtVisibleCount((c) => c + 1), 420);
    return () => clearTimeout(t);
  }, [dealSequence, dealtVisibleCount]);

  const syncedPlayerCards = useMemo(
    () => dealSequence.slice(0, dealtVisibleCount).filter((d) => d.side === 'player').map((d) => d.card),
    [dealSequence, dealtVisibleCount]
  );

  const syncedBankerCards = useMemo(
    () => dealSequence.slice(0, dealtVisibleCount).filter((d) => d.side === 'banker').map((d) => d.card),
    [dealSequence, dealtVisibleCount]
  );

  useEffect(() => {
    if (
      gameState?.phase === 'RESULT_DISPLAY' &&
      gameState?.result &&
      gameState?.roundId &&
      dealtVisibleCount >= dealSequence.length &&
      lastAnnouncedResultRoundRef.current !== gameState.roundId
    ) {
      lastAnnouncedResultRoundRef.current = gameState.roundId;
      announceRoundResult(
        {
          result: gameState.result,
          playerScore: gameState.playerScore,
          bankerScore: gameState.bankerScore,
          playerNatural: gameState.playerNatural,
          bankerNatural: gameState.bankerNatural,
        },
        soundEnabled
      );
      if (currentBets.some((b) => b.status === 'WON')) {
        playWinChime(soundEnabled);
      }
    }
  }, [gameState?.phase, gameState?.result, gameState?.roundId, dealtVisibleCount, dealSequence.length, soundEnabled]);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        const statePromise = api.getState().then((state) => {
          if (active && state) setGameState(state);
          return state;
        });
        const cfgPromise = api.getConfig().then((cfg) => {
          if (active && cfg) setConfig(cfg);
          return cfg;
        });
        const roadmapsPromise = api
          .getRoadmaps()
          .then((maps) => {
            if (active && maps) setRoadmaps(maps);
            return maps;
          })
          .catch(() => null);

        const launch = readLaunchSession();
        const isLaunchMode = hasLaunchSession(launch);

        const authPromise = (async () => {
          if (isLaunchMode) {
            setLaunchSession(launch);
            const res = await api.launchSession(launch);
            if (!active) return;
            setAuth(res.accessToken, res.refreshToken, res.user);
            return;
          }
          if (!accessToken) {
            const guest = await api.guestSession();
            if (!active) return;
            setAuth(guest.accessToken, guest.refreshToken, guest.user);
            return;
          }
          try {
            const wallet = await api.getWallet();
            if (!active) return;
            updateWalletBalance(wallet.walletBalanceMinor);
          } catch (authErr) {
            const status = authErr?.response?.status;
            if (status === 401 || status === 403) {
              const guest = await api.guestSession();
              if (!active) return;
              setAuth(guest.accessToken, guest.refreshToken, guest.user);
              return;
            }
            throw authErr;
          }
        })();

        const [state] = await Promise.all([statePromise, cfgPromise, roadmapsPromise, authPromise]);
        if (!active) return;
        if (state?.roundId && useGameStore.getState().accessToken) {
          const bets = await api.getMyBets({ roundId: state.roundId }).catch(() => null);
          if (active && Array.isArray(bets)) setCurrentBets(bets);
        }
      } catch (err) {
        if (active) {
          const errCode = err?.response?.data?.code;
          if (errCode === 'SESSION_EXPIRED') {
            setSessionExpired(true);
            return;
          }
          pushToast(extractApiError(err, 'Unable to load live table.'), 'error');
          setTimeout(() => {
            if (active && !useGameStore.getState().gameState) {
              bootstrap();
            }
          }, 2500);
        }
      }
    }
    bootstrap();
    const handleOnline = () => {
      if (active && !useGameStore.getState().gameState) {
        bootstrap();
      }
    };
    window.addEventListener('online', handleOnline);
    if (accessToken) {
      connectBaccaratSocket(accessToken);
    }
    return () => {
      active = false;
      window.removeEventListener('online', handleOnline);
      disconnectBaccaratSocket();
    };
  }, [accessToken]);

  // Fallback polling when WebSocket is disconnected on slow/flaky internet
  useEffect(() => {
    if (wsConnected) return undefined;
    let active = true;
    let lastRoundId = useGameStore.getState().gameState?.roundId;

    const poll = async () => {
      try {
        const nextState = await api.getState();
        if (!active || !nextState) return;
        setGameState(nextState);
        if (nextState.roundId !== lastRoundId || nextState.phase === 'RESULT_DISPLAY') {
          lastRoundId = nextState.roundId;
          const maps = await api.getRoadmaps().catch(() => null);
          if (active && maps) setRoadmaps(maps);
        }
      } catch {
        // Silent retry on next tick
      }
    };

    const id = setInterval(poll, 2500);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [wsConnected]);

  const isBettingOpen = !sessionExpired && gameState?.phase === 'BETTING_OPEN' && gameState?.gameEnabled;
  const acceptedBets = currentBets.filter((b) => b.status === 'ACCEPTED');
  const totalBetMinor = acceptedBets.reduce((sum, b) => sum + b.stakeMinor, 0);

  useEffect(() => {
    if (!isBettingOpen && chipFanOpen) {
      setChipFanOpen(false);
    }
  }, [isBettingOpen, chipFanOpen]);

  const controlsStatusText = !gameState?.phase
    ? 'CONNECTING TO TABLE...'
    : gameState.phase === 'BETTING_CLOSED'
      ? 'NO MORE BETS'
      : gameState.phase === 'DEALING' || dealtVisibleCount < dealSequence.length
        ? 'DEALING CARDS'
        : 'WAIT FOR NEXT GAME';

  const handlePlaceBet = async (betType) => {
    if (!isBettingOpen || !gameState?.roundId || busy) return;
    unlockDealerAudio();
    setBusy(true);
    try {
      const bet = await api.placeBet({
        roundId: gameState.roundId,
        betType,
        stakeMinor: selectedChip,
        idempotencyKey: generateIdempotencyKey(),
      });
      upsertBet(bet);
      announceBetPlaced(soundEnabled);
      const wallet = await api.getWallet();
      updateWalletBalance(wallet.walletBalanceMinor);
    } catch (err) {
      if (err?.response?.data?.code === 'SESSION_EXPIRED') {
        setSessionExpired(true);
        return;
      }
      pushToast(extractApiError(err, 'Bet rejected.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleUndo = async () => {
    if (!isBettingOpen || acceptedBets.length === 0 || busy) return;
    setBusy(true);
    try {
      const latest = acceptedBets[0];
      const cancelled = await api.cancelBet(latest.id);
      upsertBet(cancelled);
      const wallet = await api.getWallet();
      updateWalletBalance(wallet.walletBalanceMinor);
    } catch (err) {
      pushToast(extractApiError(err, 'Could not undo bet.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleClear = async () => {
    if (!isBettingOpen || acceptedBets.length === 0 || busy) return;
    setBusy(true);
    try {
      const cancelled = await api.clearCurrentRound();
      cancelled.forEach((b) => upsertBet(b));
      const wallet = await api.getWallet();
      updateWalletBalance(wallet.walletBalanceMinor);
    } catch (err) {
      pushToast(extractApiError(err, 'Could not clear bets.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRebet = async () => {
    if (!isBettingOpen || busy) return;
    setBusy(true);
    try {
      const placed = await api.rebetLastRound();
      placed.forEach((b) => upsertBet(b));
      const wallet = await api.getWallet();
      updateWalletBalance(wallet.walletBalanceMinor);
    } catch (err) {
      pushToast(extractApiError(err, 'Rebet failed.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const settledWins = currentBets.filter((b) => b.status === 'WON');
  const currencySymbol = getCurrencySymbol(launchSession?.currency);
  const handleExitLobby = () => {
    if (launchSession?.closeUrl) {
      exitGame(launchSession.closeUrl);
      return;
    }
    navigate('/history');
  };
  const activeIdx = Math.max(0, CHIPS.findIndex((c) => c.value === selectedChip));
  const activeChipObj = CHIPS[activeIdx] || CHIPS[3];
  const prevChipObj = CHIPS[(activeIdx - 1 + CHIPS.length) % CHIPS.length];
  const nextChipObj = CHIPS[(activeIdx + 1) % CHIPS.length];

  return (
    <div
      className="fixed inset-0 xl:static w-full h-[100dvh] max-h-[100dvh] overflow-hidden text-[#f8f5f0] flex flex-col justify-between bg-[#3c0608] xl:bg-[#140202]"
      style={{
        backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.04) 22%, rgba(0,0,0,0.18) 100%), url(${baccaratTableBg})`,
        backgroundSize: '100% auto',
        backgroundPosition: 'center 52px',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* Top Studio Header Bar */}
      <header className="flex items-center justify-between gap-3 px-2.5 py-1.5 xl:px-4 xl:py-2 bg-[#070506] border-b border-yellow-500/35 shadow-[0_4px_18px_rgba(0,0,0,0.75)] z-30 shrink-0">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="hidden md:block bg-gradient-to-br from-amber-500 to-amber-700 text-white font-black text-[0.72rem] leading-[1.05] px-[9px] py-[5px] rounded-[6px] tracking-[0.04em] uppercase shadow-[0_2px_10px_rgba(0,0,0,0.5)] border border-yellow-300/60">
            SPEED
            <br />
            BACCARAT
          </div>
          <div className="flex flex-col gap-[1px]">
            <div className="text-[0.78rem] md:text-[0.88rem] font-extrabold text-white flex items-center gap-2">
              <span>Royal Speed Baccarat 1</span>
              <span className="inline-flex items-center gap-1 text-[0.75rem] md:text-[0.78rem] opacity-90">
                <Users size={13} /> {gameState?.onlinePlayers ?? 1}
              </span>
            </div>
            <div className="text-[0.64rem] md:text-[0.72rem] text-white/80">{currencySymbol} 20 – 1,000,000</div>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1">
          <div className="text-[0.66rem] md:text-[0.7rem] text-white/80 flex items-center gap-2.5">
            <span>ID: #{gameState?.roundNumber ?? '---'}</span>
            <span className="font-bold text-white">{user?.displayName || user?.username || 'Player'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleExitLobby}
              className="w-[28px] h-[28px] md:w-8 md:h-8 rounded-full bg-black/60 border border-white/30 text-white inline-flex items-center justify-center cursor-pointer hover:bg-yellow-500/25 hover:border-yellow-300"
              aria-label="History"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={toggleSound}
              className="w-[28px] h-[28px] md:w-8 md:h-8 rounded-full bg-black/60 border border-white/30 text-white inline-flex items-center justify-center cursor-pointer hover:bg-yellow-500/25 hover:border-yellow-300"
              aria-label="Toggle Sound"
            >
              {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>
            <button
              type="button"
              onClick={() => setMyBetsOpen(true)}
              className="w-[28px] h-[28px] md:w-8 md:h-8 rounded-full bg-black/60 border border-white/30 text-white inline-flex items-center justify-center cursor-pointer hover:bg-yellow-500/25 hover:border-yellow-300"
              aria-label="My Bets"
            >
              <MessageSquare size={15} />
            </button>
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="w-[28px] h-[28px] md:w-8 md:h-8 rounded-full bg-black/60 border border-white/30 text-white inline-flex items-center justify-center cursor-pointer hover:bg-yellow-500/25 hover:border-yellow-300"
              aria-label="Payout Rules"
            >
              <BookOpen size={15} />
            </button>
            {user?.role === 'ADMIN' && (
              <Link
                to="/admin"
                className="w-[28px] h-[28px] md:w-8 md:h-8 rounded-full bg-black/60 border border-white/30 text-white inline-flex items-center justify-center no-underline hover:bg-yellow-500/25 hover:border-yellow-300"
                aria-label="Admin"
              >
                <Shield size={15} />
              </Link>
            )}
            {launchSession?.closeUrl ? (
              <button
                type="button"
                onClick={() => exitGame(launchSession.closeUrl)}
                className="px-2.5 py-1 md:px-3.5 md:py-[5px] rounded-full bg-black/65 border-[1.5px] border-yellow-500 text-[#fde047] font-extrabold text-[0.7rem] md:text-[0.78rem] inline-flex items-center gap-1.5 cursor-pointer hover:bg-yellow-500/20"
              >
                <Crown size={14} /> Lobby
              </button>
            ) : (
              <Link
                to="/history"
                className="px-2.5 py-1 md:px-3.5 md:py-[5px] rounded-full bg-black/65 border-[1.5px] border-yellow-500 text-[#fde047] font-extrabold text-[0.7rem] md:text-[0.78rem] inline-flex items-center gap-1.5 no-underline hover:bg-yellow-500/20"
              >
                <Crown size={14} /> Lobby
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Center Crimson Felt Studio Stage */}
      <DealerHandsStage
        phase={gameState?.phase}
        playerCards={gameState?.playerCards ?? []}
        bankerCards={gameState?.bankerCards ?? []}
        visibleCountOverride={dealtVisibleCount}
        playerTotal={gameState?.playerScore}
        bankerTotal={gameState?.bankerScore}
        result={gameState?.result}
        playerNatural={gameState?.playerNatural}
        bankerNatural={gameState?.bankerNatural}
        gameState={gameState}
        receivedAtMs={stateReceivedAtMs}
        totalRounds={roadmaps?.totalRounds ?? 0}
        playerWins={roadmaps?.playerWins ?? 0}
        bankerWins={roadmaps?.bankerWins ?? 0}
        ties={roadmaps?.ties ?? 0}
        settledWins={settledWins}
      />

      {/* Bottom 3-Column Casino HUD */}
      <div className="w-full max-w-full grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[270px_minmax(420px,590px)_320px] items-start xl:items-end justify-between gap-[3px] xl:gap-3.5 px-1.5 py-0.5 xl:px-3.5 xl:py-2.5 z-20 shrink-0">
        <BeadRoadBoard
          roadmaps={roadmaps}
          balanceMinor={user?.walletBalanceMinor ?? 0}
          totalBetMinor={totalBetMinor}
        />

        <div className="col-span-2 row-start-2 xl:col-auto xl:row-auto min-w-0 w-full flex flex-col items-center gap-1.5">
          <BaccaratBetTable
            currentBets={currentBets}
            gameState={gameState}
            visiblePlayerCards={syncedPlayerCards}
            visibleBankerCards={syncedBankerCards}
            allCardsDealt={dealtVisibleCount >= dealSequence.length}
            disabled={!isBettingOpen || busy}
            onPlaceBet={handlePlaceBet}
          />

          {isBettingOpen ? (
            <div className="w-full grid grid-cols-[1fr_auto_1fr] xl:flex items-center justify-center gap-2.5 px-2.5 py-1 xl:px-0">
              <div className="justify-self-start flex items-center gap-2">
                <button
                  type="button"
                  disabled={!isBettingOpen || busy || acceptedBets.length === 0}
                  onClick={handleUndo}
                  className="w-[34px] h-[34px] md:w-[38px] md:h-[38px] rounded-[10px] bg-black/40 border border-white/25 text-white inline-flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed select-none [-webkit-tap-highlight-color:transparent]"
                  title="Undo"
                  aria-label="Undo"
                >
                  <Undo2 size={15} />
                </button>
              </div>

              <div className="hidden xl:block">
                <ChipRack
                  selectedChip={selectedChip}
                  onSelectChip={(val) => {
                    playChipClink(soundEnabled);
                    setSelectedChip(val);
                  }}
                  disabled={!isBettingOpen || busy}
                />
              </div>

              <div className="flex xl:hidden relative items-center justify-center">
                {chipFanOpen && (
                  <div
                    className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 w-[min(310px,92vw)] sm:w-[340px] h-[248px] rounded-t-[170px] rounded-b-[20px] border border-white/15 shadow-[0_-14px_36px_rgba(0,0,0,0.78)] flex items-end justify-center z-40"
                    style={{
                      background: 'radial-gradient(circle at 50% 82%, rgba(56, 8, 10, 0.94), rgba(20, 4, 5, 0.94))',
                    }}
                    role="radiogroup"
                    aria-label="Select chip value"
                  >
                    {CHIPS.map((c, idx) => {
                      const angleDeg = -80 + (idx * 160) / (CHIPS.length - 1);
                      const rad = (angleDeg * Math.PI) / 180;
                      const radius = 132;
                      const x = Math.sin(rad) * radius;
                      const y = -Math.cos(rad) * radius + 12;
                      return (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() => {
                            playChipClink(soundEnabled);
                            setSelectedChip(c.value);
                            setChipFanOpen(false);
                          }}
                          className={`absolute left-1/2 -ml-[22px] bottom-[42px] w-[44px] h-[44px] rounded-full border-2 border-dashed border-white/75 text-[0.7rem] font-black text-white flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.5)] cursor-pointer select-none [-webkit-tap-highlight-color:transparent] ${selectedChip === c.value ? 'ring-2 ring-[#fde047] scale-110' : ''
                            }`}
                          style={{
                            backgroundColor: c.bg,
                            transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`,
                          }}
                        >
                          {c.label}
                        </button>
                      );
                    })}
                  </div>
                )}
                {!chipFanOpen && (
                  <>
                    <span
                      className="absolute -translate-x-5 z-[41] w-8 h-8 rounded-full border-2 border-dashed border-white/75 text-[0.56rem] font-black text-white flex items-center justify-center opacity-85 pointer-events-none"
                      style={{ backgroundColor: prevChipObj.bg }}
                      aria-hidden="true"
                    >
                      {prevChipObj.label}
                    </span>
                    <span
                      className="absolute translate-x-5 z-[41] w-8 h-8 rounded-full border-2 border-dashed border-white/75 text-[0.56rem] font-black text-white flex items-center justify-center opacity-85 pointer-events-none"
                      style={{ backgroundColor: nextChipObj.bg }}
                      aria-hidden="true"
                    >
                      {nextChipObj.label}
                    </span>
                  </>
                )}
                <button
                  type="button"
                  disabled={!isBettingOpen || busy}
                  onClick={() => setChipFanOpen((v) => !v)}
                  className="relative z-[45] w-[46px] h-[46px] sm:w-[56px] sm:h-[56px] rounded-full border-2 border-dashed border-white/80 text-[0.78rem] sm:text-[0.85rem] font-black text-white flex items-center justify-center shadow-[0_0_0_4px_rgba(255,255,255,0.12),0_0_0_2px_#fde047,0_8px_20px_rgba(0,0,0,0.65)] cursor-pointer select-none [-webkit-tap-highlight-color:transparent]"
                  style={{ backgroundColor: activeChipObj.bg }}
                  aria-label={`Selected chip ${activeChipObj.label}`}
                >
                  {activeChipObj.label}
                </button>
              </div>

              <div className="justify-self-end flex items-center gap-2">
                <button
                  type="button"
                  disabled={!isBettingOpen || busy || acceptedBets.length === 0}
                  onClick={handleClear}
                  className="w-[34px] h-[34px] md:w-[38px] md:h-[38px] rounded-[10px] bg-black/40 border border-white/25 text-white inline-flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed select-none [-webkit-tap-highlight-color:transparent]"
                  title="Clear"
                  aria-label="Clear"
                >
                  <Trash2 size={15} />
                </button>

                <button
                  type="button"
                  disabled={!isBettingOpen || busy}
                  onClick={handleRebet}
                  className="w-[34px] h-[34px] md:w-[38px] md:h-[38px] rounded-[10px] bg-black/40 border border-white/25 text-white inline-flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed select-none [-webkit-tap-highlight-color:transparent]"
                  title="Rebet"
                  aria-label="Rebet"
                >
                  <RotateCcw size={15} />
                </button>
              </div>
            </div>
          ) : (
            <div className="w-full flex justify-center items-center min-h-[28px] sm:min-h-[38px] md:min-h-[46px]" role="status" aria-live="polite">
              <span className="text-[0.8rem] sm:text-[0.86rem] font-extrabold tracking-[0.08em] text-white/90 uppercase">
                {controlsStatusText}
              </span>
            </div>
          )}
        </div>

        <BigRoadBoard
          roadmaps={roadmaps}
          wsConnected={wsConnected}
          onOpenMyBets={() => setMyBetsOpen(true)}
        />
      </div>

      {/* Mobile-only bottom balance footer + ticker */}
      <div
        className="flex xl:hidden shrink-0 flex-col items-stretch gap-0.5 z-30 px-3 pt-1 pb-[max(8px,env(safe-area-inset-bottom))]"
        style={{
          background: 'linear-gradient(180deg, rgba(24, 3, 4, 0.55) 0%, rgba(12, 2, 3, 0.96) 100%)',
        }}
      >
        <div className="flex justify-between items-center text-[0.62rem] text-white/85 whitespace-nowrap overflow-hidden text-ellipsis">
          <span className="inline-flex items-center gap-1">
            <Users size={11} />
            <strong>{gameState?.onlinePlayers ?? 1}</strong>
            <span>• {roadmaps?.totalRounds ?? 0} ROUNDS</span>
            <span>• P {roadmaps?.playerWins ?? 0}</span>
            <span>• B {roadmaps?.bankerWins ?? 0}</span>
            <span>• T {roadmaps?.ties ?? 0}</span>
          </span>
          {settledWins.length > 0 && (
            <span className="text-[#fde047] font-extrabold">
              WON ₹ {formatCredits(settledWins.reduce((s, w) => s + (w.totalReturnMinor || 0), 0))}
            </span>
          )}
        </div>
        <div className="flex justify-between items-center">
          <div>
            <div className="text-[0.56rem] text-white/70 tracking-[0.06em] uppercase">BALANCE</div>
            <div className="text-[0.88rem] font-black text-white tabular-nums">
              ₹ {formatCredits(user?.walletBalanceMinor ?? 0)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[0.56rem] text-white/70 tracking-[0.06em] uppercase">TOTAL BET</div>
            <div className="text-[0.88rem] font-black text-white tabular-nums">
              ₹ {formatCredits(totalBetMinor)}
            </div>
          </div>
        </div>
      </div>

      <PayoutRulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
      <MyBetsDrawer open={myBetsOpen} bets={currentBets} onClose={() => setMyBetsOpen(false)} />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      {sessionExpired && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[80] bg-black/80 flex items-center justify-center p-4"
        >
          <div className="bg-gradient-to-br from-[#180e12]/95 to-[#0b080b]/95 border border-yellow-500/40 rounded-2xl shadow-[0_14px_36px_rgba(0,0,0,0.75)] max-w-[360px] w-full p-6 text-center">
            <h2 className="m-0 mb-2 text-[#fde047] text-[1.1rem] font-black">Session Expired</h2>
            <p className="m-0 mb-4 text-[0.85rem] text-white/85">
              Your game session is invalid or has expired. Please return to the lobby to relaunch.
            </p>
            <button
              type="button"
              onClick={() => exitGame(launchSession?.closeUrl)}
              className="bg-gradient-to-br from-yellow-400 to-yellow-600 text-[#1a0709] border border-yellow-200 font-extrabold rounded-[10px] px-5 py-2.5 cursor-pointer hover:brightness-110"
            >
              Return to Lobby
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
