import { getCardDisplay, calculateCardTotalDisplay } from '../utils/baccarat';

export function PlayingCard({ card }) {
  const { rank, suit, isRed } = getCardDisplay(card);
  return (
    <div className={`sb-casino-card ${isRed ? 'red' : 'black'}`} aria-label={`${rank} of ${card?.suit}`}>
      <div className="sb-card-corner">
        <span>{rank}</span>
        <span style={{ fontSize: '0.92rem' }}>{suit}</span>
      </div>
      <div className="sb-card-barcode" aria-hidden="true" />
      <div className="sb-card-corner bottom">
        <span>{rank}</span>
        <span style={{ fontSize: '0.92rem' }}>{suit}</span>
      </div>
    </div>
  );
}

export function HandZone({ title, cards = [], score, isNatural, accentColor }) {
  const displayTotal = score !== null && score !== undefined ? score : calculateCardTotalDisplay(cards);
  return (
    <div
      style={{
        background: 'rgba(0,0,0,0.38)',
        border: `1.5px solid ${accentColor}`,
        borderRadius: 16,
        padding: 12,
        minHeight: 148,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <span style={{ fontWeight: 900, letterSpacing: '0.08em', fontSize: '0.85rem' }}>{title}</span>
        <span
          style={{
            padding: '2px 10px',
            borderRadius: 999,
            background: accentColor,
            color: '#fff',
            fontWeight: 900,
            fontSize: '0.85rem',
          }}
        >
          {cards.length > 0 ? displayTotal : '-'}
          {isNatural ? ' NAT' : ''}
        </span>
      </div>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
        {cards.length === 0 ? (
          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem', paddingTop: 28 }}>
            Awaiting deal...
          </div>
        ) : (
          cards.map((c, idx) => <PlayingCard key={`${c.rank}-${c.suit}-${idx}`} card={c} />)
        )}
      </div>
    </div>
  );
}
