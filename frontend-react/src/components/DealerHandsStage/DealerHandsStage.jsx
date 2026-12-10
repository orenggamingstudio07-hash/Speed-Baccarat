import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Crown } from 'lucide-react';
import { calculateRemainingSeconds } from '../../utils/baccarat';
import { useGameStore } from '../../store/useGameStore';
import { AnimatedCard } from './AnimatedCard';
import { ResultOverlay } from './ResultOverlay';
import { playCardSlideSound, playCountdownTick } from './soundEffects';
import dealerHandLeft from '../../assets/dealer-hand-left.webp';
import dealerHandRight from '../../assets/dealer-hand-right.webp';

function buildBaccaratDealSequence(playerCards = [], bankerCards = []) {
  const seq = [];
  const maxLen = Math.min(3, Math.max(playerCards.length, bankerCards.length));
  for (let i = 0; i < maxLen; i += 1) {
    if (playerCards[i]) seq.push({ side: 'player', index: i, card: playerCards[i] });
    if (bankerCards[i]) seq.push({ side: 'banker', index: i, card: bankerCards[i] });
  }
  return seq;
}

const CARD_BACK_STYLE = {
  backgroundColor: '#5c0a14',
  backgroundImage: `
    radial-gradient(circle at 50% 50%, rgba(250, 204, 21, 0.32) 0, rgba(250, 204, 21, 0.32) 1.4px, transparent 1.5px),
    repeating-linear-gradient(45deg, rgba(250, 204, 21, 0.2) 0, rgba(250, 204, 21, 0.2) 1px, transparent 1px, transparent 6px),
    repeating-linear-gradient(-45deg, rgba(250, 204, 21, 0.2) 0, rgba(250, 204, 21, 0.2) 1px, transparent 1px, transparent 6px)
  `,
  backgroundSize: '8px 8px, 100% 100%, 100% 100%',
  boxShadow: 'inset 0 0 0 2px rgba(253, 224, 71, 0.55)',
};

export const DealerHandsStage = memo(function DealerHandsStage({
  phase,
  playerCards = [],
  bankerCards = [],
  visibleCountOverride,
  result,
  gameState,
  receivedAtMs,
  totalRounds = 0,
  playerWins = 0,
  bankerWins = 0,
  ties = 0,
  settledWins = [],
}) {
  const [nowMs, setNowMs] = useState(Date.now());
  const [visibleCount, setVisibleCount] = useState(0);
  const [activeDeal, setActiveDeal] = useState(null);
  const soundEnabled = useGameStore((s) => s.soundEnabled);

  const isBettingOpen = phase === 'BETTING_OPEN' && (gameState?.gameEnabled ?? true);

  useEffect(() => {
    if (!isBettingOpen) return undefined;
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 500);
    return () => clearInterval(id);
  }, [isBettingOpen]);

  const dealSequence = useMemo(
    () => buildBaccaratDealSequence(playerCards, bankerCards),
    [playerCards, bankerCards]
  );

  useEffect(() => {
    if (typeof visibleCountOverride === 'number') return undefined;
    if (dealSequence.length === 0) {
      setVisibleCount(0);
      return undefined;
    }
    if (visibleCount >= dealSequence.length) return undefined;
    const placeTimer = setTimeout(() => setVisibleCount((prev) => prev + 1), 420);
    return () => clearTimeout(placeTimer);
  }, [dealSequence, visibleCount, visibleCountOverride]);

  const effectiveVisibleCount =
    typeof visibleCountOverride === 'number' ? visibleCountOverride : visibleCount;

  useEffect(() => {
    if (effectiveVisibleCount <= 0 || dealSequence.length === 0) {
      setActiveDeal(null);
      return;
    }
    const latest = dealSequence[effectiveVisibleCount - 1];
    if (!latest) return;
    setActiveDeal({ key: effectiveVisibleCount, side: latest.side });
    playCardSlideSound(soundEnabled);
  }, [effectiveVisibleCount, dealSequence, soundEnabled]);

  const visiblePlayerCards = dealSequence
    .slice(0, effectiveVisibleCount)
    .filter((d) => d.side === 'player')
    .map((d) => d.card);

  const visibleBankerCards = dealSequence
    .slice(0, effectiveVisibleCount)
    .filter((d) => d.side === 'banker')
    .map((d) => d.card);

  const remaining = isBettingOpen
    ? calculateRemainingSeconds(gameState?.serverTime, gameState?.bettingClosesAt, receivedAtMs, nowMs)
    : 0;

  const lastTickRef = useRef(null);
  useEffect(() => {
    if (!isBettingOpen) {
      lastTickRef.current = null;
      return;
    }
    if (remaining >= 1 && remaining <= 3 && lastTickRef.current !== remaining) {
      lastTickRef.current = remaining;
      playCountdownTick(soundEnabled);
    }
  }, [isBettingOpen, remaining, soundEnabled]);

  const allCardsDealt = effectiveVisibleCount >= dealSequence.length;
  const showResult = phase === 'RESULT_DISPLAY' && Boolean(result) && allCardsDealt;

  const totalBettingSec = gameState?.bettingDurationSeconds ?? 10;
  const ringRadius = 29;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringProgress = Math.max(0, Math.min(1, remaining / totalBettingSec));
  const ringOffset = ringCircumference * (1 - ringProgress);

  return (
    <section className="relative flex-1 min-h-[156px] sm:min-h-[172px] md:min-h-0 flex flex-col items-center justify-end md:justify-start pt-[78px] sm:pt-[88px] pb-1.5 md:pt-[clamp(120px,17vh,175px)] md:pb-2 px-[clamp(12px,3vw,28px)] overflow-hidden">
      {/* Dealer Hands */}
      <div
        className="pointer-events-none select-none absolute top-0 left-1/2 -translate-x-1/2 flex items-start justify-center gap-[56px] sm:gap-[88px] md:gap-[140px] z-[4]"
        aria-hidden="true"
      >
        <img
          src={dealerHandLeft}
          alt=""
          decoding="async"
          style={
            activeDeal?.side === 'player'
              ? {
                  animation: `${
                    activeDeal.key % 2 === 0 ? 'dhsHandAssistLeftA' : 'dhsHandAssistLeftB'
                  } 520ms cubic-bezier(0.25,0.85,0.3,1) forwards`,
                }
              : undefined
          }
          className="h-[78px] sm:h-[88px] md:h-[135px] w-auto object-contain will-change-transform"
        />
        <img
          src={dealerHandRight}
          alt=""
          decoding="async"
          style={
            activeDeal
              ? {
                  animation: `${
                    activeDeal.side === 'player'
                      ? activeDeal.key % 2 === 0
                        ? 'dhsHandPullPlayerA'
                        : 'dhsHandPullPlayerB'
                      : activeDeal.key % 2 === 0
                      ? 'dhsHandPullBankerA'
                      : 'dhsHandPullBankerB'
                  } 520ms cubic-bezier(0.25,0.85,0.3,1) forwards`,
                }
              : undefined
          }
          className="h-[78px] sm:h-[88px] md:h-[135px] w-auto object-contain will-change-transform"
        />
      </div>

      {/* Left Discard Holder */}
      <div
        className="hidden lg:flex absolute left-[calc(50%-275px)] top-[14px] w-[84px] h-[114px] rounded-[12px] bg-gradient-to-br from-neutral-900/80 via-black/70 to-neutral-800/75 border-[1.5px] border-amber-300/45 shadow-[inset_0_1px_12px_rgba(255,255,255,0.12),0_14px_28px_rgba(0,0,0,0.65)] -rotate-[8deg] items-center justify-center pointer-events-none z-[3]"
        aria-hidden="true"
      >
        <div
          className="w-[56px] h-[82px] rounded-[6px] border-[1.5px] border-white/95 shadow-[0_3px_0_#d4d4d8,0_6px_0_#a1a1aa,0_10px_16px_rgba(0,0,0,0.65)]"
          style={CARD_BACK_STYLE}
        />
      </div>

      {/* Right Dealing Shoe (close to right dealer hand on all screens) */}
      <div
        className="flex absolute right-[4%] sm:right-[12%] md:right-[calc(50%-245px)] lg:right-[calc(50%-275px)] top-1 md:top-[12px] scale-[0.58] sm:scale-[0.72] lg:scale-100 origin-top-right items-center gap-1.5 -rotate-[16deg] pointer-events-none z-[3]"
        aria-hidden="true"
      >
        {/* LED Shoe Status Strip */}
        <div
          className={`w-[8px] h-[54px] rounded-full bg-gradient-to-b from-amber-300 via-yellow-500 to-amber-700 border border-yellow-100/70 transition-all duration-150 ${
            activeDeal
              ? 'shadow-[0_0_20px_rgba(250,204,21,0.95),0_0_34px_rgba(245,158,11,0.85)] brightness-125'
              : 'shadow-[0_0_10px_rgba(250,204,21,0.55)]'
          }`}
        />
        {/* Smoked Acrylic Casino Shoe Body */}
        <div className="relative w-[114px] h-[80px] rounded-l-[12px] rounded-r-[16px] bg-gradient-to-br from-neutral-900/85 via-black/75 to-neutral-800/80 border-[1.5px] border-amber-300/45 shadow-[inset_0_1px_14px_rgba(255,255,255,0.14),0_14px_28px_rgba(0,0,0,0.65)] flex items-center pl-2 pr-1.5 py-1.5 gap-1.5">
          {/* Brushed Gold Shoe Mouth Lip */}
          <div className="w-[4px] h-[64px] rounded-full bg-gradient-to-b from-yellow-200 via-amber-400 to-yellow-700 shadow-[0_0_6px_rgba(250,204,21,0.5)] shrink-0" />
          {/* Stacked Card Deck */}
          <div
            className="w-[44px] h-[62px] rounded-[5px] border-[1.5px] border-white/95 shadow-[2px_0_0_#e4e4e7,4px_0_0_#d4d4d8,6px_0_0_#a1a1aa,0_6px_12px_rgba(0,0,0,0.55)] shrink-0"
            style={CARD_BACK_STYLE}
          />
          {/* Weighted Pusher Block */}
          <div className="flex-1 h-[78%] rounded-[5px] bg-gradient-to-b from-neutral-700 via-neutral-800 to-neutral-900 border border-white/15 shadow-inner flex items-center justify-center">
            <div className="w-[3px] h-[55%] rounded-full bg-amber-400/50" />
          </div>
          {activeDeal && (
            <div
              key={`shoe-pull-${activeDeal.key}`}
              className="absolute left-3.5 top-2 w-[44px] h-[62px] rounded-[5px] border-[1.5px] border-white/95 shadow-[0_8px_16px_rgba(0,0,0,0.6)] [animation:dhsShoePullCard_460ms_cubic-bezier(0.25,0.85,0.3,1)_forwards] will-change-transform"
              style={CARD_BACK_STYLE}
            />
          )}
        </div>
      </div>

      {/* Left Floating Session Stats / Wins (Desktop) */}
      <div className="hidden xl:block absolute left-4 top-3 w-[210px] text-[0.74rem] text-white/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] pointer-events-none z-[6]">
        <div className="font-extrabold text-[#fde047] mb-1">
          {settledWins.length > 0 ? `${settledWins.length} BET WON` : `SHOE • ${totalRounds} ROUNDS`}
        </div>
        <div className="opacity-90">
          Player {playerWins} • Banker {bankerWins} • Tie {ties}
        </div>
        {settledWins.map((w) => (
          <div key={w.id} className="text-emerald-300 font-bold mt-0.5">
            +{Number(w.totalReturnMinor || 0).toLocaleString()} ({w.betType})
          </div>
        ))}
      </div>

      {/* Felt Heading */}
      <div className="grid grid-cols-[1fr_auto_1fr] w-[min(520px,94%)] gap-[clamp(10px,2vw,20px)] items-center mb-1 md:mb-2.5 shrink-0 text-[0.78rem] md:text-[clamp(1rem,2vw,1.5rem)] font-black tracking-[0.14em] text-[#f5c462]/75 drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] z-[2]">
        <span className="justify-self-end">PLAYER</span>
        <Crown size={18} className="text-[#f5c462]/85" />
        <span className="justify-self-start">BANKER</span>
      </div>

      {/* Player & Banker Card Zones */}
      <div className="grid grid-cols-2 w-[98%] md:w-[min(520px,94%)] gap-[14px] md:gap-[clamp(22px,4vw,46px)] items-end h-[58px] md:h-[94px] shrink-0 z-[5] [perspective:900px]">
        <div className="w-full flex flex-col items-center gap-1.5">
          <div className="w-full flex flex-row-reverse justify-start items-end gap-1 md:gap-[7px] h-[58px] md:h-[88px]" aria-label="Player cards">
            {visiblePlayerCards.map((c, idx) => (
              <AnimatedCard key={`p-${c.rank}-${c.suit}-${idx}`} card={c} side="player" isThird={idx === 2} />
            ))}
          </div>
        </div>

        <div className="w-full flex flex-col items-center gap-1.5">
          <div className="w-full flex flex-row justify-start items-end gap-1 md:gap-[7px] h-[58px] md:h-[88px]" aria-label="Banker cards">
            {visibleBankerCards.map((c, idx) => (
              <AnimatedCard key={`b-${c.rank}-${c.suit}-${idx}`} card={c} side="banker" isThird={idx === 2} />
            ))}
          </div>
        </div>
      </div>

      {/* Countdown Ring Popup Overlay (zero layout height) */}
      {isBettingOpen && (
        <div
          className="absolute bottom-2 md:bottom-4 left-1/2 -translate-x-1/2 z-[7] pointer-events-none"
          role="status"
          aria-live="polite"
          aria-label={`${remaining} seconds remaining`}
        >
          <div className="relative w-[46px] h-[46px] md:w-[68px] md:h-[68px] rounded-full bg-[#100c08]/80 border-[1.5px] border-white/65 shadow-[0_8px_24px_rgba(0,0,0,0.65)] flex items-center justify-center">
            <svg viewBox="0 0 68 68" className="absolute inset-0 w-full h-full -rotate-90">
              <circle cx="34" cy="34" r={ringRadius} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="5.5" />
              <circle
                cx="34"
                cy="34"
                r={ringRadius}
                fill="none"
                stroke={remaining <= 3 ? '#ef4444' : '#facc15'}
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-[stroke-dashoffset] duration-300 ease-linear"
              />
            </svg>
            <span className="relative text-[1.15rem] md:text-[1.55rem] font-black text-white leading-none tabular-nums">
              {remaining}
            </span>
          </div>
        </div>
      )}

      {/* Result Overlay */}
      <ResultOverlay result={result} visible={showResult} />
    </section>
  );
});
