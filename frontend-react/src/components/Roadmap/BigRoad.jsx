import { memo, useEffect, useRef } from 'react';
import { ROADMAP_ROWS, buildGridMatrix } from './roadmapUtils';
import { BigRoadGridCell } from './RoadCell';

export const BigRoad = memo(function BigRoad({
  bigRoadCells = [],
  leadingTies = 0,
  minCols = 20,
  compact = false,
  embedded = false,
}) {
  const scrollRef = useRef(null);
  const matrix = buildGridMatrix(bigRoadCells, minCols, ROADMAP_ROWS);
  const latestRound = bigRoadCells.length > 0 ? bigRoadCells[bigRoadCells.length - 1]?.roundNumber : null;

  useEffect(() => {
    const el = scrollRef.current;
    if (el && bigRoadCells.length > 0) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [bigRoadCells.length]);

  const gridEl = (
    <div
      ref={scrollRef}
      className="w-full overflow-x-auto rm-scroll-hide bg-white border border-gray-300 rounded-[8px]"
      aria-label="Big Road"
    >
      <div className="inline-flex min-w-full gap-[1px] bg-gray-200">
        {matrix.map((colCells, cIdx) => (
          <div
            key={cIdx}
            className={`grid gap-[1px] flex-1 shrink-0 ${
              compact
                ? 'grid-rows-[repeat(6,12px)] min-w-[12px]'
                : 'grid-rows-[repeat(6,15px)] min-w-[15px] xl:grid-rows-[repeat(6,16px)] xl:min-w-[16px]'
            }`}
          >
            {colCells.map((cell, rIdx) => (
              <div key={rIdx} className="bg-white flex items-center justify-center">
                <BigRoadGridCell
                  cell={cell}
                  leadingTies={cIdx === 0 && rIdx === 0 ? leadingTies : 0}
                  isLatest={Boolean(cell && cell.roundNumber === latestRound)}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );

  if (embedded) return gridEl;

  return (
    <div className="bg-white rounded-[14px] border border-gray-300 p-[4px] xl:p-[6px] shadow-[0_8px_24px_rgba(0,0,0,0.45)] overflow-hidden">
      {gridEl}
    </div>
  );
});
