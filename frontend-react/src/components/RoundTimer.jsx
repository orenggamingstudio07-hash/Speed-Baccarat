import { useEffect, useState } from 'react';
import { calculateRemainingSeconds } from '../utils/baccarat';

export function RoundTimer({ gameState, receivedAtMs }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!gameState) return;
    const update = () => {
      const target =
        gameState.phase === 'BETTING_OPEN' ? gameState.bettingClosesAt : gameState.phaseEndsAt;
      setSeconds(calculateRemainingSeconds(gameState.serverTime, target, receivedAtMs));
    };
    update();
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [gameState, receivedAtMs]);

  const phaseLabel = gameState?.phase?.replace('_', ' ') ?? 'LOADING';
  const isOpen = gameState?.phase === 'BETTING_OPEN';

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <div>
        <div style={{ fontSize: '0.72rem', color: '#fde047', fontWeight: 700, letterSpacing: '0.08em' }}>
          ROUND #{gameState?.roundNumber ?? '---'}
        </div>
        <div style={{ fontSize: '0.88rem', fontWeight: 800, color: isOpen ? '#34d399' : '#fca5a5' }}>
          {phaseLabel}
        </div>
      </div>

      <div
        aria-label="Round countdown timer"
        style={{
          width: 54,
          height: 54,
          borderRadius: '50%',
          border: `3px solid ${isOpen ? '#10b981' : '#eab308'}`,
          background: 'rgba(0,0,0,0.55)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.15rem',
          fontWeight: 900,
          color: '#fef08a',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {seconds}s
      </div>
    </div>
  );
}
