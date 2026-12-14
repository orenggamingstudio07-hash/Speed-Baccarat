import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { calculateRemainingSeconds, getCardDisplay } from '../../utils/baccarat';
import { useGameStore } from '../../store/useGameStore';
import { ResultOverlay } from './ResultOverlay';
import dealerHandsTopVideo from '../../assets/dealer-hands-top.webm';

function buildBaccaratDealSequence(playerCards = [], bankerCards = []) {
  const seq = [];
  const maxLen = Math.min(3, Math.max(playerCards.length, bankerCards.length));
  for (let i = 0; i < maxLen; i += 1) {
    if (playerCards[i]) seq.push({ side: 'player', index: i, card: playerCards[i] });
    if (bankerCards[i]) seq.push({ side: 'banker', index: i, card: bankerCards[i] });
  }
  return seq;
}

function RiderCardBackSvg({ landscape = false }) {
  return (
    <svg
      viewBox={landscape ? '0 0 140 100' : '0 0 100 140'}
      className="w-full h-full block rounded-[1px]"
      aria-hidden="true"
    >
      <rect width={landscape ? 140 : 100} height={landscape ? 100 : 140} fill="#ffffff" rx="1" />
      <g transform={landscape ? 'translate(140,0) rotate(90)' : undefined}>
        {/* Red ornate outer field */}
        <rect x="6" y="6" width="88" height="128" rx="1" fill="#c82027" />
        <rect x="8.5" y="8.5" width="83" height="123" rx="0.5" fill="none" stroke="#ffffff" strokeWidth="1.2" opacity="0.9" />
        {/* Filigree corner & border accents */}
        <path
          d="M12 18 Q20 12 28 18 M72 18 Q80 12 88 18 M12 122 Q20 128 28 122 M72 122 Q80 128 88 122"
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.6"
          opacity="0.85"
        />
        <circle cx="17" cy="17" r="4.5" fill="none" stroke="#ffffff" strokeWidth="1.3" opacity="0.85" />
        <circle cx="83" cy="17" r="4.5" fill="none" stroke="#ffffff" strokeWidth="1.3" opacity="0.85" />
        <circle cx="17" cy="123" r="4.5" fill="none" stroke="#ffffff" strokeWidth="1.3" opacity="0.85" />
        <circle cx="83" cy="123" r="4.5" fill="none" stroke="#ffffff" strokeWidth="1.3" opacity="0.85" />

        {/* Side crescent medallions */}
        <path d="M12 52 Q28 70 12 88" fill="none" stroke="#ffffff" strokeWidth="1.6" opacity="0.85" />
        <path d="M88 52 Q72 70 88 88" fill="none" stroke="#ffffff" strokeWidth="1.6" opacity="0.85" />

        {/* Top & Bottom Rider-Back Wheels */}
        {[44, 96].map((cy) => (
          <g key={cy}>
            <circle cx="50" cy={cy} r="23" fill="#b91c1c" stroke="#ffffff" strokeWidth="2" />
            <circle cx="50" cy={cy} r="18.5" fill="none" stroke="#ffffff" strokeWidth="1.1" strokeDasharray="2.5 2" />
            {/* Spokes */}
            <line x1="50" y1={cy - 17} x2="50" y2={cy + 17} stroke="#ffffff" strokeWidth="1.6" opacity="0.9" />
            <line x1="33" y1={cy} x2="67" y2={cy} stroke="#ffffff" strokeWidth="1.3" opacity="0.75" />
            <line x1="38" y1={cy - 12} x2="62" y2={cy + 12} stroke="#ffffff" strokeWidth="1.2" opacity="0.7" />
            <line x1="62" y1={cy - 12} x2="38" y2={cy + 12} stroke="#ffffff" strokeWidth="1.2" opacity="0.7" />
            <circle cx="50" cy={cy} r="5.5" fill="#ffffff" />
            <circle cx="50" cy={cy} r="2.8" fill="#c82027" />
          </g>
        ))}

        {/* Center diamond bridge */}
        <polygon points="50,62 58,70 50,78 42,70" fill="#c82027" stroke="#ffffff" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

function FlipBoxCard({ card, landscape = false, forceFaceDown = false }) {
  const { rank, suit, isRed } = card ? getCardDisplay(card) : { rank: '', suit: '', isRed: false };
  const ink = isRed ? 'text-[#c81e2b]' : 'text-[#111827]';
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    if (forceFaceDown || !card) {
      setFlipped(false);
      return undefined;
    }
    setFlipped(false);
    const t = setTimeout(() => setFlipped(true), 880);
    return () => clearTimeout(t);
  }, [forceFaceDown, card?.rank, card?.suit]);

  return (
    <div
      className={`w-full h-full ${!forceFaceDown && card ? '[animation:dhsCardFromHand_100ms_ease-out_830ms_both]' : ''
        }`}
      style={{ perspective: '700px' }}
    >
      <div
        className="relative w-full h-full transition-transform duration-400 ease-out will-change-transform"
        style={{
          transformStyle: 'preserve-3d',
          transform: flipped
            ? 'rotateZ(0deg) rotateY(0deg)'
            : 'rotateZ(-22deg) rotateY(-180deg)',
        }}
      >
        {/* Front Face — Crisp Rectangle Card with Single Rank + Suit */}
        <div
          className={`absolute inset-0 rounded-[1px] bg-gradient-to-br from-white via-[#fcfbf8] to-[#f3efe6] border border-slate-300 shadow-[0_3px_8px_rgba(0,0,0,0.5)] select-none ${ink}`}
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(0deg)',
          }}
        >
          {/* Inner card frame */}
          <div className="absolute inset-[2px] rounded-[1px] border border-slate-200/80 pointer-events-none" />

          {landscape ? (
            <div className="relative w-full h-full flex items-center justify-between px-1.5">
              <span className="text-[0.52rem] sm:text-[0.65rem] font-black leading-none">{rank}</span>
              <span className="text-[0.78rem] sm:text-[1.02rem] leading-none">{suit}</span>
              <span className="text-[0.52rem] sm:text-[0.65rem] font-black leading-none rotate-180">{rank}</span>
            </div>
          ) : (
            <div className="relative w-full h-full flex items-center justify-center">
              <span className="absolute top-[2px] left-[3px] text-[0.46rem] sm:text-[0.58rem] font-black leading-none tracking-tighter">
                {rank}
              </span>
              <span className="text-[0.82rem] sm:text-[1.12rem] md:text-[1.25rem] leading-none">{suit}</span>
              <span className="absolute bottom-[2px] right-[3px] text-[0.46rem] sm:text-[0.58rem] font-black leading-none tracking-tighter rotate-180">
                {rank}
              </span>
            </div>
          )}
        </div>

        {/* Back Face — Exact Red Bicycle Rider-Back SVG */}
        <div
          className="absolute inset-0 rounded-[1px] bg-white shadow-[0_3px_8px_rgba(0,0,0,0.5)]"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: landscape ? 'rotateX(-180deg)' : 'rotateY(-180deg)',
          }}
        >
          <RiderCardBackSvg landscape={landscape} />
        </div>
      </div>
    </div>
  );
}

function MiniCornerSlot({ card }) {
  if (!card) {
    return (
      <div
        className="w-[18px] h-[25px] sm:w-[22px] sm:h-[30px] rounded-[3px] overflow-hidden shadow-xs opacity-95"
        aria-hidden="true"
      >
        <RiderCardBackSvg />
      </div>
    );
  }
  const { rank, suit, isRed } = getCardDisplay(card);
  return (
    <div
      className={`w-[18px] h-[25px] sm:w-[22px] sm:h-[30px] rounded-[3px] bg-white border border-slate-300 flex flex-col items-center justify-center leading-none font-black shadow-sm ${isRed ? 'text-red-600' : 'text-slate-900'
        }`}
    >
      <span className="text-[0.55rem] sm:text-[0.62rem]">{rank}</span>
      <span className="text-[0.55rem] sm:text-[0.62rem]">{suit}</span>
    </div>
  );
}

export const DealerHandsStage = memo(function DealerHandsStage({
  phase,
  playerCards = [],
  bankerCards = [],
  visibleCountOverride,
  topViewZoomed = false,
  result,
  gameState,
  receivedAtMs,
}) {
  const [nowMs, setNowMs] = useState(Date.now());
  const [visibleCount, setVisibleCount] = useState(0);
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
    const placeTimer = setTimeout(() => setVisibleCount((prev) => prev + 1), 900);
    return () => clearTimeout(placeTimer);
  }, [dealSequence, visibleCount, visibleCountOverride]);

  const effectiveVisibleCount =
    typeof visibleCountOverride === 'number' ? visibleCountOverride : visibleCount;

  const remaining = isBettingOpen
    ? calculateRemainingSeconds(gameState?.serverTime, gameState?.bettingClosesAt, receivedAtMs, nowMs)
    : 0;

  const visiblePlayerCards = dealSequence
    .slice(0, effectiveVisibleCount)
    .filter((d) => d.side === 'player')
    .map((d) => d.card);

  const visibleBankerCards = dealSequence
    .slice(0, effectiveVisibleCount)
    .filter((d) => d.side === 'banker')
    .map((d) => d.card);

  const allCardsDealt = effectiveVisibleCount >= dealSequence.length;
  const showResult = phase === 'RESULT_DISPLAY' && Boolean(result) && allCardsDealt;
  const isTopView = phase === 'DEALING' || phase === 'REVEALING' || phase === 'SETTLING';
  const hasDealtCards = effectiveVisibleCount > 0 && isTopView;
  const showDealerHandsTop =
    (phase === 'DEALING' || phase === 'REVEALING') &&
    topViewZoomed &&
    effectiveVisibleCount > 0;

  const activeDeal = effectiveVisibleCount > 0 ? dealSequence[effectiveVisibleCount - 1] : null;
  const handVideoRef = useRef(null);

  useEffect(() => {
    const v = handVideoRef.current;
    if (!v || !showDealerHandsTop || effectiveVisibleCount <= 0) return;
    try {
      v.currentTime = 0.2;
      v.playbackRate = 2.25;
      v.play()?.catch(() => { });
    } catch {
      // Ignore video seek errors in non-media environments (e.g. jsdom tests)
    }
  }, [effectiveVisibleCount, showDealerHandsTop]);

  const handTargetLeft = useMemo(() => {
    if (!activeDeal) return '12%';
    const { side, index } = activeDeal;
    if (side === 'player') {
      if (index === 0) return '5.0%';
      if (index === 1) return '-4.0%';
      return '-13.5%';
    }
    if (index === 0) return '16.0%';
    if (index === 1) return '25.0%';
    return '34.8%';
  }, [activeDeal]);

  const statusPillText = isBettingOpen
    ? `Place your bets • ${remaining}s`
    : phase === 'BETTING_CLOSED'
      ? 'No more bets'
      : showResult
        ? result === 'TIE'
          ? 'Tie'
          : `${result === 'PLAYER' ? 'Player' : 'Banker'} Wins`
        : phase === 'DEALING' || phase === 'REVEALING' || phase === 'SETTLING'
          ? 'Dealing cards'
          : 'Connecting...';

  return (
    <div className="absolute inset-0 pointer-events-none z-10">
      {/* Top-Left Mini A / B Card Strip (matches reference UI) */}
      <div className="absolute top-2 left-2 sm:top-3 sm:left-3 bg-black/55 backdrop-blur-sm border border-amber-400/50 rounded-lg px-2 py-1.5 flex flex-col gap-1">
        <div className="flex items-center gap-1">
          <span className="w-3 text-[0.65rem] font-black text-amber-300">A</span>
          <MiniCornerSlot card={visiblePlayerCards[0]} />
          <MiniCornerSlot card={visiblePlayerCards[1]} />
          <MiniCornerSlot card={visiblePlayerCards[2]} />
        </div>
        <div className="flex items-center gap-1">
          <span className="w-3 text-[0.65rem] font-black text-amber-300">B</span>
          <MiniCornerSlot card={visibleBankerCards[0]} />
          <MiniCornerSlot card={visibleBankerCards[1]} />
          <MiniCornerSlot card={visibleBankerCards[2]} />
        </div>
      </div>

      {/* Top-Right Status Pill */}
      <div
        className={`absolute top-2 right-2 sm:top-3 sm:right-3 px-3 py-1 rounded-full text-[0.72rem] sm:text-[0.8rem] font-bold border shadow-md backdrop-blur-sm ${isBettingOpen
          ? 'bg-emerald-950/75 border-emerald-400/70 text-emerald-200'
          : 'bg-black/70 border-amber-400/70 text-amber-200'
          }`}
        role="status"
        aria-live="polite"
      >
        {statusPillText}
      </div>

      {/* Zoom-synced Table Layer: matches BaccaratPlayPage scale-[1.68] -translate-y-[4%] at origin 50% 74% */}
      <div
        style={{ transformOrigin: '50% 74%' }}
        className={`absolute inset-0 pointer-events-none will-change-transform transition-transform duration-[1400ms] ease-in-out ${topViewZoomed ? 'scale-[1.68] -translate-y-[4%]' : 'scale-100 translate-y-0'
          }`}
      >
        {/* 6-Box Card Overlay: standard 5:7 playing card proportions with natural table perspective slant */}
        <div className="absolute inset-0 pointer-events-none" aria-label="Dealt cards on table">
          {/* PLAYER 1st (innermost) */}
          {hasDealtCards && visiblePlayerCards[0] && (
            <div
              style={{ left: '42.0%', top: '59.3%', width: '5.6%', height: '12.4%', transform: 'skewX(-1.5deg)' }}
              className="absolute"
            >
              <FlipBoxCard
                key={`p-0-${visiblePlayerCards[0].rank}-${visiblePlayerCards[0].suit}`}
                card={visiblePlayerCards[0]}
              />
            </div>
          )}
          {/* PLAYER 2nd (middle) */}
          {hasDealtCards && visiblePlayerCards[1] && (
            <div
              style={{ left: '32.9%', top: '59.3%', width: '5.6%', height: '12.4%', transform: 'skewX(-3.5deg)' }}
              className="absolute"
            >
              <FlipBoxCard
                key={`p-1-${visiblePlayerCards[1].rank}-${visiblePlayerCards[1].suit}`}
                card={visiblePlayerCards[1]}
              />
            </div>
          )}
          {/* PLAYER 3rd (outer horizontal) */}
          {hasDealtCards && visiblePlayerCards[2] && (
            <div
              style={{ left: '22.4%', top: '61.1%', width: '7.8%', height: '9.2%', transform: 'skewX(-6deg)' }}
              className="absolute"
            >
              <FlipBoxCard
                key={`p-2-${visiblePlayerCards[2].rank}-${visiblePlayerCards[2].suit}`}
                card={visiblePlayerCards[2]}
                landscape
              />
            </div>
          )}

          {/* BANKER 1st (innermost) */}
          {hasDealtCards && visibleBankerCards[0] && (
            <div
              style={{ left: '53.2%', top: '59.3%', width: '5.6%', height: '12.4%', transform: 'skewX(1.5deg)' }}
              className="absolute"
            >
              <FlipBoxCard
                key={`b-0-${visibleBankerCards[0].rank}-${visibleBankerCards[0].suit}`}
                card={visibleBankerCards[0]}
              />
            </div>
          )}
          {/* BANKER 2nd (middle) */}
          {hasDealtCards && visibleBankerCards[1] && (
            <div
              style={{ left: '62.1%', top: '59.3%', width: '5.6%', height: '12.4%', transform: 'skewX(3.5deg)' }}
              className="absolute"
            >
              <FlipBoxCard
                key={`b-1-${visibleBankerCards[1].rank}-${visibleBankerCards[1].suit}`}
                card={visibleBankerCards[1]}
              />
            </div>
          )}
          {/* BANKER 3rd (outer horizontal) */}
          {hasDealtCards && visibleBankerCards[2] && (
            <div
              style={{ left: '70.7%', top: '61.1%', width: '7.8%', height: '9.2%', transform: 'skewX(6deg)' }}
              className="absolute"
            >
              <FlipBoxCard
                key={`b-2-${visibleBankerCards[2].rank}-${visibleBankerCards[2].suit}`}
                card={visibleBankerCards[2]}
                landscape
              />
            </div>
          )}
        </div>

        {/* Persistent Transparent Dealer Hands: 52% width matches box card size 1:1 */}
        {showDealerHandsTop && (
          <div
            style={{ left: handTargetLeft, top: '31%', width: '52%' }}
            className="absolute pointer-events-none z-20 will-change-transform transition-all duration-500 ease-in-out"
          >
            <video
              ref={handVideoRef}
              src={dealerHandsTopVideo}
              preload="auto"
              muted
              playsInline
              className="w-full h-auto block"
            />
          </div>
        )}
      </div>

      <ResultOverlay result={result} visible={showResult} />
    </div>
  );
});
