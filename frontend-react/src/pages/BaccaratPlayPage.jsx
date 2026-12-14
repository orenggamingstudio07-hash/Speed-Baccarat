import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  Volume2,
  VolumeX,
  BookOpen,
  Users,
  Undo2,
  Trash2,
  RotateCcw,
  Home,
  Coins,
  History,
  ScrollText,
} from 'lucide-react';
import { api } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { useGameStore } from '../store/useGameStore';
import { connectBaccaratSocket, disconnectBaccaratSocket } from '../ws/stompClient';
import { DealerHandsStage } from '../components/DealerHandsStage/DealerHandsStage';
import { BaccaratBetTable } from '../components/BaccaratBetTable';
import { CHIPS, ChipRack } from '../components/ChipRack';
import { RoadmapPanel } from '../components/roadmap/RoadmapPanel';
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
import baccaratStudioVideo from '../assets/baccarat-studio.mp4';

function isTokenExpired(token) {
  if (!token || typeof token !== 'string') return true;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof payload?.exp === 'number') {
      return payload.exp * 1000 <= Date.now() + 5000;
    }
    return false;
  } catch {
    return true;
  }
}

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
  const [classicView, setClassicView] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dealtVisibleCount, setDealtVisibleCount] = useState(0);
  const [topViewZoomed, setTopViewZoomed] = useState(false);
  const bgVideoRef = useRef(null);
  const lastVideoPhaseRef = useRef(null);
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

  useEffect(() => {
    const video = bgVideoRef.current;
    const phase = gameState?.phase;
    if (!video || !phase) return;
    const phaseKey = `${gameState?.roundId || 'init'}:${phase}`;
    if (lastVideoPhaseRef.current === phaseKey) return;
    lastVideoPhaseRef.current = phaseKey;

    try {
      if (phase === 'BETTING_OPEN') {
        video.playbackRate = 1.0;
        video.currentTime = 0;
        video.play()?.catch(() => { });
      } else if (phase === 'BETTING_CLOSED') {
        video.playbackRate = 1.0;
        if (video.currentTime < 10.5 || video.currentTime > 16.8) {
          video.currentTime = 11.8;
        }
        video.play()?.catch(() => { });
      } else if (phase === 'DEALING') {
        // Steady top-down view starts at 16.8s and stays steady through 21.4s
        video.playbackRate = 0.45;
        if (video.currentTime < 16.8 || video.currentTime > 20.5) {
          video.currentTime = 16.8;
        }
        video.play()?.catch(() => { });
      } else if (phase === 'REVEALING' || phase === 'SETTLING') {
        video.playbackRate = 0.45;
        if (video.currentTime < 16.8 || video.currentTime > 21.2) {
          video.currentTime = 19.5;
        }
        video.play()?.catch(() => { });
      } else if (phase === 'RESULT_DISPLAY') {
        // Cards are hidden before camera moves back up (21.5s -> 26.4s)
        video.playbackRate = 1.0;
        if (video.currentTime < 21.4 || video.currentTime > 26.4) {
          video.currentTime = 21.5;
        }
        video.play()?.catch(() => { });
      }
    } catch {
      // Ignore video seek errors in non-media environments (e.g. jsdom tests)
    }
  }, [gameState?.phase, gameState?.roundId]);

  const handleVideoTimeUpdate = () => {
    const video = bgVideoRef.current;
    const phase = gameState?.phase;
    if (!video || !phase) return;
    if (phase === 'BETTING_OPEN') {
      if (video.currentTime >= 9.6) {
        video.currentTime = 5.0;
      }
    } else if (phase === 'BETTING_CLOSED') {
      if (video.currentTime >= 16.8) {
        video.currentTime = 16.8;
        video.pause();
      }
    } else if (phase === 'DEALING' || phase === 'REVEALING' || phase === 'SETTLING') {
      if (video.currentTime >= 21.2) {
        video.currentTime = 21.2;
        video.pause();
      }
    } else if (phase === 'RESULT_DISPLAY') {
      if (video.currentTime >= 26.4) {
        video.currentTime = 26.4;
        video.pause();
      }
    }
  };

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
    const delayMs = dealtVisibleCount === 0 ? 1200 : 1200;
    const t = setTimeout(() => setDealtVisibleCount((c) => c + 1), delayMs);
    return () => clearTimeout(t);
  }, [dealSequence, dealtVisibleCount]);

  useEffect(() => {
    const phase = gameState?.phase;
    if (phase === 'DEALING') {
      const t = setTimeout(() => setTopViewZoomed(true), 350);
      return () => clearTimeout(t);
    }
    if (phase === 'REVEALING' || phase === 'SETTLING') {
      setTopViewZoomed(true);
      return undefined;
    }
    setTopViewZoomed(false);
    return undefined;
  }, [gameState?.phase]);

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
          const storedToken = useGameStore.getState().accessToken;
          if (!storedToken || isTokenExpired(storedToken)) {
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
    return () => {
      active = false;
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  useEffect(() => {
    if (!accessToken || isTokenExpired(accessToken)) return undefined;
    const connectTimer = setTimeout(() => {
      connectBaccaratSocket(accessToken);
    }, 100);
    return () => {
      clearTimeout(connectTimer);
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
  const recentPills = (roadmaps?.beadPlate ?? []).slice(-16);

  return (
    <div className="min-h-[100dvh] w-full bg-[#f4f5f7] text-slate-900 flex flex-col">
      {/* Top Dark Navy Bar */}
      <div className="bg-[#0d192b] text-white px-3 py-2 flex items-center justify-between text-[0.82rem] font-bold shrink-0">
        <button
          type="button"
          onClick={handleExitLobby}
          className="inline-flex items-center gap-1.5 text-white hover:text-amber-300 bg-transparent border-0 p-0 cursor-pointer"
        >
          <ChevronLeft size={16} />
          <span>Royal Speed Baccarat 1</span>
        </button>

        <div className="flex items-center gap-3 text-[0.78rem]">
          <span className="hidden sm:inline-flex items-center gap-1 text-white/75 font-medium">
            <Users size={13} /> {gameState?.onlinePlayers ?? 1}
          </span>
          <span className="font-semibold text-white">
            {user?.displayName || user?.username || 'Player'}
          </span>
        </div>
      </div>

      {/* White Sub-Header */}
      <header className="bg-white border-b border-slate-200 px-3 py-2 flex items-center justify-between gap-2 shadow-xs shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-amber-400 text-slate-900 flex items-center justify-center shadow-xs">
            <ScrollText size={16} />
          </div>
          <span className="font-bold text-slate-800 text-[0.95rem]">Baccarat</span>
          <span className="hidden sm:inline text-[0.72rem] text-slate-400 font-medium">
            #{gameState?.roundNumber ?? '---'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            className="p-2 rounded-md bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 cursor-pointer inline-flex items-center justify-center"
            title={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
          >
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>

          <div className="px-3 py-1.5 rounded-md bg-slate-100 border border-slate-200 text-slate-800 font-bold text-[0.82rem] inline-flex items-center gap-1.5 tabular-nums">
            <Coins size={15} className="text-amber-500" />
            <span>
              {currencySymbol} {formatCredits(user?.walletBalanceMinor ?? 0)}
            </span>
          </div>

          <button
            type="button"
            onClick={handleExitLobby}
            className="p-2 rounded-md bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 cursor-pointer inline-flex items-center justify-center"
            title="Home / Lobby"
            aria-label="Home"
          >
            <Home size={16} />
          </button>
        </div>
      </header>

      {/* Main 2-Column Studio Grid */}
      <main className="max-w-[1440px] w-full mx-auto p-2 sm:p-3 grid grid-cols-1 lg:grid-cols-[1.12fr_0.88fr] gap-3 items-start flex-1">
        {/* Left Column: 16:9 Live Dealer Video + Roadmap Strip */}
        <div className="flex flex-col gap-3 min-w-0">
          <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-black shadow-sm border border-slate-200">
            <video
              ref={bgVideoRef}
              src={baccaratStudioVideo}
              muted
              muted={!soundEnabled}
              playsInline
              autoPlay
              preload="auto"
              onTimeUpdate={handleVideoTimeUpdate}
              style={{ transformOrigin: '50% 74%' }}
              className={`w-full h-full object-cover will-change-transform transition-transform duration-[1400ms] ease-in-out ${topViewZoomed ? 'scale-[1.68] -translate-y-[4%]' : 'scale-100 translate-y-0'
                }`}
            />
            <DealerHandsStage
              phase={gameState?.phase}
              playerCards={gameState?.playerCards ?? []}
              bankerCards={gameState?.bankerCards ?? []}
              visibleCountOverride={dealtVisibleCount}
              topViewZoomed={topViewZoomed}
              result={gameState?.result}
              gameState={gameState}
              receivedAtMs={stateReceivedAtMs}
            />
          </div>

          {/* White Roadmap Strip Card */}
          <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-2.5 sm:p-3 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setRulesOpen(true)}
                className="border border-slate-200 rounded-md px-2.5 py-1.5 text-[0.74rem] font-semibold text-slate-700 inline-flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer bg-white"
              >
                <BookOpen size={14} />
                <span>RULES</span>
              </button>

              <div className="flex-1 flex items-center gap-1 overflow-x-auto py-0.5 min-w-0">
                {recentPills.length > 0 ? (
                  recentPills.map((cell, idx) => {
                    const res = cell.result;
                    const label = res === 'PLAYER' ? 'P' : res === 'BANKER' ? 'B' : 'TI';
                    const cls =
                      res === 'PLAYER'
                        ? 'bg-[#9ec296] text-slate-900'
                        : res === 'BANKER'
                          ? 'bg-[#cbb799] text-slate-900'
                          : 'bg-[#e08e26] text-white';
                    return (
                      <span
                        key={cell.roundId || idx}
                        className={`w-6 h-6 rounded-sm text-[0.7rem] font-bold inline-flex items-center justify-center shrink-0 ${cls}`}
                      >
                        {label}
                      </span>
                    );
                  })
                ) : (
                  <span className="text-[0.74rem] text-slate-400 px-1">
                    Waiting for completed rounds...
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setClassicView((v) => !v)}
                className="border border-slate-200 rounded-md px-2.5 py-1.5 text-[0.74rem] font-semibold text-slate-700 inline-flex items-center gap-2 hover:bg-slate-50 cursor-pointer bg-white"
              >
                <span>Classic</span>
                <span
                  className={`w-7 h-4 rounded-full p-0.5 transition-colors inline-flex items-center ${classicView ? 'bg-amber-400 justify-end' : 'bg-slate-200 justify-start'
                    }`}
                >
                  <span className="w-3 h-3 rounded-full bg-white shadow-xs" />
                </span>
              </button>
            </div>

            {classicView && (
              <div className="pt-1 border-t border-slate-100">
                <RoadmapPanel
                  roadmaps={roadmaps}
                  wsConnected={wsConnected}
                  onOpenMyBets={() => setMyBetsOpen(true)}
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
              <button
                type="button"
                onClick={() => navigate('/history')}
                className="border border-slate-200 rounded-md px-3 py-1.5 text-[0.78rem] font-semibold text-slate-700 inline-flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer bg-white"
              >
                <History size={14} />
                <span>History</span>
              </button>

              <div className="flex items-center gap-2">
                {settledWins.length > 0 && (
                  <span className="text-[0.76rem] font-extrabold text-emerald-600">
                    WON {currencySymbol} {formatCredits(settledWins.reduce((s, w) => s + (w.totalReturnMinor || 0), 0))}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setMyBetsOpen(true)}
                  className="bg-[#d4a017] hover:bg-[#c19012] text-white rounded-md px-3.5 py-1.5 text-[0.78rem] font-bold inline-flex items-center gap-2 cursor-pointer border-0"
                >
                  <span>Open Bets</span>
                  <span className="bg-black/20 rounded-full px-1.5 py-0.5 text-[0.68rem] leading-none">
                    {currentBets.length}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Chip Selector + Betting Grid */}
        <div className="flex flex-col gap-3 min-w-0">
          {/* Chip Selector Card */}
          <div className="bg-white rounded-lg border border-amber-300/80 shadow-xs p-2.5 flex flex-col gap-2">
            <div className="text-center text-[0.76rem] font-bold text-[#c59318]">
              Min: 20 || Max: 1,000,000
            </div>

            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                disabled={!isBettingOpen || busy || acceptedBets.length === 0}
                onClick={handleUndo}
                className="w-9 h-9 rounded-md bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 inline-flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                title="Undo"
                aria-label="Undo"
              >
                <Undo2 size={15} />
              </button>

              <div className="flex-1 overflow-x-auto py-1">
                <ChipRack
                  selectedChip={selectedChip}
                  onSelectChip={(val) => {
                    playChipClink(soundEnabled);
                    setSelectedChip(val);
                  }}
                  disabled={!isBettingOpen || busy}
                />
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={!isBettingOpen || busy || acceptedBets.length === 0}
                  onClick={handleClear}
                  className="w-9 h-9 rounded-md bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 inline-flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Clear"
                  aria-label="Clear"
                >
                  <Trash2 size={15} />
                </button>
                <button
                  type="button"
                  disabled={!isBettingOpen || busy}
                  onClick={handleRebet}
                  className="w-9 h-9 rounded-md bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 inline-flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Rebet"
                  aria-label="Rebet"
                >
                  <RotateCcw size={15} />
                </button>
              </div>
            </div>
          </div>

          {/* Betting Grid Card */}
          <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-2.5">
            <BaccaratBetTable
              currentBets={currentBets}
              gameState={gameState}
              allCardsDealt={dealtVisibleCount >= dealSequence.length}
              disabled={!isBettingOpen || busy}
              onPlaceBet={handlePlaceBet}
            />
            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[0.74rem] text-slate-500">
              <span>Total Bet: <strong className="text-slate-800">{currencySymbol} {formatCredits(totalBetMinor)}</strong></span>
              <span>
                P {roadmaps?.playerWins ?? 0} • B {roadmaps?.bankerWins ?? 0} • T {roadmaps?.ties ?? 0}
              </span>
            </div>
          </div>
        </div>
      </main>

      <PayoutRulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
      <MyBetsDrawer open={myBetsOpen} bets={currentBets} onClose={() => setMyBetsOpen(false)} />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      {sessionExpired && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[80] bg-black/75 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-[360px] w-full p-6 text-center">
            <h2 className="m-0 mb-2 text-slate-900 text-[1.1rem] font-black">Session Expired</h2>
            <p className="m-0 mb-4 text-[0.85rem] text-slate-600">
              Your game session is invalid or has expired. Please return to the lobby to relaunch.
            </p>
            <button
              type="button"
              onClick={() => exitGame(launchSession?.closeUrl)}
              className="bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold rounded-[10px] px-5 py-2.5 cursor-pointer border-0"
            >
              Return to Lobby
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
