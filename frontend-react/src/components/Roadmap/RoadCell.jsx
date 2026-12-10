import './roadmap.css';

export function BeadRoadCell({ cell, isLatest = false, size = 'md' }) {
  if (!cell) return null;
  const bg =
    cell.outcome === 'PLAYER'
      ? 'bg-blue-600'
      : cell.outcome === 'BANKER'
      ? 'bg-red-600'
      : 'bg-green-600';
  const letter = cell.outcome === 'PLAYER' ? 'P' : cell.outcome === 'BANKER' ? 'B' : 'T';
  const dim =
    size === 'sm'
      ? 'w-[12px] h-[12px] text-[0.45rem]'
      : 'w-[15px] h-[15px] xl:w-[17px] xl:h-[17px] text-[0.55rem] xl:text-[0.62rem]';

  return (
    <span
      className={`relative rounded-full font-black text-white inline-flex items-center justify-center leading-none select-none ${bg} ${dim} ${
        isLatest ? 'rm-latest-pulse ring-1 ring-yellow-400' : ''
      }`}
      title={`Round #${cell.roundNumber}: ${cell.outcome}`}
    >
      {letter}
      {cell.bankerPair && (
        <span
          className="absolute -top-[1px] -left-[1px] w-[4.5px] h-[4.5px] rounded-full bg-red-600 ring-1 ring-white"
          aria-label="Banker Pair"
        />
      )}
      {cell.playerPair && (
        <span
          className="absolute -bottom-[1px] -right-[1px] w-[4.5px] h-[4.5px] rounded-full bg-blue-600 ring-1 ring-white"
          aria-label="Player Pair"
        />
      )}
    </span>
  );
}

export function BigRoadGridCell({ cell, leadingTies = 0, isLatest = false }) {
  if (!cell && leadingTies > 0) {
    return (
      <div className="relative w-full h-full flex items-center justify-center" title={`Leading Ties: ${leadingTies}`}>
        <svg viewBox="0 0 20 20" className="w-[82%] h-[82%]">
          <line x1="4" y1="16" x2="16" y2="4" stroke="#16a34a" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
        {leadingTies > 1 && (
          <span className="absolute inset-0 flex items-center justify-center text-[0.52rem] font-black text-green-700 leading-none">
            {leadingTies}
          </span>
        )}
      </div>
    );
  }

  if (!cell) return null;

  const borderCls = cell.outcome === 'BANKER' ? 'border-red-600' : 'border-blue-600';

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center ${
        isLatest ? 'bg-amber-50' : ''
      }`}
      title={`Round #${cell.roundNumber}: ${cell.outcome}${cell.tieCount > 0 ? ` (Ties: ${cell.tieCount})` : ''}`}
    >
      <span
        className={`relative w-[78%] h-[78%] rounded-full border-[2.2px] ${borderCls} ${
          isLatest ? 'rm-latest-pulse' : ''
        }`}
      >
        {cell.bankerPair && (
          <span
            className="absolute -top-[2px] -left-[2px] w-[4.5px] h-[4.5px] rounded-full bg-red-600 ring-1 ring-white"
            aria-label="Banker Pair"
          />
        )}
        {cell.playerPair && (
          <span
            className="absolute -bottom-[2px] -right-[2px] w-[4.5px] h-[4.5px] rounded-full bg-blue-600 ring-1 ring-white"
            aria-label="Player Pair"
          />
        )}
      </span>

      {cell.tieCount > 0 && (
        <>
          <svg viewBox="0 0 20 20" className="absolute inset-0 w-full h-full pointer-events-none">
            <line x1="4" y1="16" x2="16" y2="4" stroke="#16a34a" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          {cell.tieCount > 1 && (
            <span className="absolute inset-0 flex items-center justify-center text-[0.5rem] font-black text-green-700 bg-white/70 rounded-full leading-none pointer-events-none">
              {cell.tieCount}
            </span>
          )}
        </>
      )}
    </div>
  );
}

export function DerivedRoadCell({ cell, kind, isLatest = false }) {
  if (!cell) return null;
  const isRed = cell.color === 'RED';

  if (kind === 'bigEyeBoy') {
    return (
      <span
        className={`w-[72%] h-[72%] rounded-full border-[1.8px] ${
          isRed ? 'border-red-600' : 'border-blue-600'
        } ${isLatest ? 'rm-latest-pulse' : ''}`}
        title={`Big Eye Boy: ${cell.color}`}
      />
    );
  }

  if (kind === 'smallRoad') {
    return (
      <span
        className={`w-[68%] h-[68%] rounded-full ${
          isRed ? 'bg-red-600' : 'bg-blue-600'
        } ${isLatest ? 'rm-latest-pulse' : ''}`}
        title={`Small Road: ${cell.color}`}
      />
    );
  }

  // Cockroach Road: diagonal slash
  return (
    <svg
      viewBox="0 0 16 16"
      className={`w-[78%] h-[78%] ${isLatest ? 'rm-latest-pulse rounded-full' : ''}`}
      aria-label={`Cockroach Road: ${cell.color}`}
    >
      <line
        x1="3"
        y1="13"
        x2="13"
        y2="3"
        stroke={isRed ? '#dc2626' : '#2563eb'}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
