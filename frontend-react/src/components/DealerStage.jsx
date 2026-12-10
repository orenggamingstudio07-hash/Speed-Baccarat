import { useEffect, useMemo, useState } from 'react';
import { Crown } from 'lucide-react';
import { PlayingCard } from './PlayingCard';
import { calculateRemainingSeconds } from '../utils/baccarat';
import dealerHandLeft from '../assets/dealer-hand-left.svg';
import dealerHandRight from '../assets/dealer-hand-right.svg';

/**
 * Builds standard Baccarat alternating deal sequence: P1, B1, P2, B2, P3, B3.
 */
function buildDealSequence(playerCards = [], bankerCards = []) {
  const seq = [];
  const maxLen = Math.max(playerCards.length, bankerCards.length);
  for (let i = 0; i < maxLen; i += 1) {
    if (playerCards[i]) seq.push({ side: 'PLAYER', index: i, card: playerCards[i] });
    if (bankerCards[i]) seq.push({ side: 'BANKER', index: i, card: bankerCards[i] });
  }
  return seq;
}

export function DealerStage({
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
  const [handAction, setHandAction] = useState('idle'); // 'idle' | 'dealing-shoe' | 'dealing-player' | 'dealing-banker'

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  const playerCards = gameState?.playerCards ?? [];
  const bankerCards = gameState?.bankerCards ?? [];
  const dealSequence = useMemo(
    () => buildDealSequence(playerCards, bankerCards),
    [playerCards, bankerCards]
  );

  // Reveal cards 1-by-1 with dealer hand animation
  useEffect(() => {
    if (dealSequence.length === 0) {
      setVisibleCount(0);
      setHandAction('idle');
      return;
    }

    if (visibleCount >= dealSequence.length) {
      setHandAction('idle');
      return;
    }

    const nextStep = dealSequence[visibleCount];
    setHandAction('dealing-shoe');

    // Step 1: Pull card out of shoe (0–300ms), Step 2: Glide hand to Player/Banker (300–540ms)
    const glideTimer = setTimeout(() => {
      setHandAction(nextStep.side === 'PLAYER' ? 'dealing-player' : 'dealing-banker');
    }, 300);

    // Place card face-up as the hand arrives
    const placeTimer = setTimeout(() => {
      setVisibleCount((prev) => prev + 1);
    }, 540);

    // Step 3: Return hand before next card
    const resetTimer = setTimeout(() => {
      setHandAction('idle');
    }, 820);

    return () => {
      clearTimeout(glideTimer);
      clearTimeout(placeTimer);
      clearTimeout(resetTimer);
    };
  }, [dealSequence, visibleCount]);

  const visiblePlayerCards = dealSequence
    .slice(0, visibleCount)
    .filter((d) => d.side === 'PLAYER')
    .map((d) => d.card);

  const visibleBankerCards = dealSequence
    .slice(0, visibleCount)
    .filter((d) => d.side === 'BANKER')
    .map((d) => d.card);

  const isBettingOpen = gameState?.phase === 'BETTING_OPEN' && gameState?.gameEnabled;
  const remaining = isBettingOpen
    ? calculateRemainingSeconds(gameState?.serverTime, gameState?.bettingClosesAt, receivedAtMs, nowMs)
    : 0;

  const showResult =
    (gameState?.phase === 'REVEALING' ||
      gameState?.phase === 'SETTLING' ||
      gameState?.phase === 'RESULT_DISPLAY') &&
    gameState?.result &&
    visibleCount >= dealSequence.length;

  const statusText = !gameState?.phase
    ? 'CONNECTING TO TABLE...'
    : isBettingOpen
    ? `PLACE YOUR BETS • ${remaining}s`
    : gameState.phase === 'DEALING' || gameState.phase === 'REVEALING'
    ? 'DEALING CARDS...'
    : 'WAIT FOR NEXT GAME';

  return (
    <section className="sb-stage">
      <div className="sb-felt-rail" aria-hidden="true" />

      {/* Left Acrylic Discard Holder */}
      <div className="sb-discard-tray" aria-hidden="true">
        <div className="sb-card-back" />
      </div>

      {/* Right Acrylic Dealing Shoe + Red LED Scanner + Emerging Card */}
      <div className="sb-deal-shoe" aria-hidden="true">
        {handAction === 'dealing-shoe' && <div className="sb-shoe-sliding-card" />}
        <div className="sb-shoe-led" />
        <div className="sb-shoe-housing">
          <div className="sb-shoe-stack" />
          <div style={{ flex: 1, height: '80%', background: 'rgba(255,255,255,0.88)', borderRadius: 4 }} />
        </div>
      </div>

      {/* Top-Down Dealer Hands */}
      <div className="sb-dealer-hands" aria-hidden="true">
        <img
          src={dealerHandLeft}
          alt=""
          className={`sb-hand-img left ${
            showResult
              ? 'presenting'
              : handAction === 'dealing-player'
              ? 'guiding-player'
              : handAction === 'dealing-banker'
              ? 'guiding-banker'
              : ''
          }`}
        />
        <div className={`sb-hand-right-wrap ${showResult ? 'presenting' : handAction}`}>
          <img src={dealerHandRight} alt="" className="sb-hand-img right" />
        </div>
      </div>

      {/* Left Floating Session Stats / Wins */}
      <div className="sb-left-overlay">
        <div style={{ fontWeight: 800, color: '#fde047', marginBottom: 4 }}>
          {settledWins.length > 0 ? `${settledWins.length} BET WON` : `SHOE • ${totalRounds} ROUNDS`}
        </div>
        <div style={{ opacity: 0.88 }}>
          Player {playerWins} • Banker {bankerWins} • Tie {ties}
        </div>
        {settledWins.map((w) => (
          <div key={w.id} style={{ color: '#86efac', fontWeight: 700, marginTop: 3 }}>
            +{Number(w.totalReturnMinor || 0).toLocaleString()} ({w.betType})
          </div>
        ))}
      </div>

      <div className="sb-felt-heading">
        <span>PLAYER</span>
        <Crown size={18} style={{ color: 'rgba(245, 196, 98, 0.85)' }} />
        <span>BANKER</span>
      </div>

      <div className="sb-stage-cards">
        <div className="sb-stage-hand player-hand" aria-label="Player cards">
          {visiblePlayerCards.map((c, idx) => (
            <div
              key={`p-${c.rank}-${c.suit}-${idx}`}
              className={`sb-deal-card-enter ${idx === 2 ? 'sb-card-landscape-slot player' : ''}`}
            >
              <PlayingCard card={c} />
            </div>
          ))}
        </div>

        <div className="sb-stage-hand banker-hand" aria-label="Banker cards">
          {visibleBankerCards.map((c, idx) => (
            <div
              key={`b-${c.rank}-${c.suit}-${idx}`}
              className={`sb-deal-card-enter ${idx === 2 ? 'sb-card-landscape-slot banker' : ''}`}
            >
              <PlayingCard card={c} />
            </div>
          ))}
        </div>
      </div>

      <div className={`sb-status-pill ${isBettingOpen ? 'open' : ''}`} role="status" aria-live="polite">
        <span>{statusText}</span>
      </div>

      {gameState?.phase === 'RESULT_DISPLAY' && showResult && (
        <div className={`sb-result-pill ${gameState.result}`} role="status" aria-live="polite">
          <div>{gameState.result}</div>
          <div style={{ fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.12em', opacity: 0.9, marginTop: 2 }}>
            ROYAL SPEED BACCARAT
          </div>
        </div>
      )}
    </section>
  );
}
