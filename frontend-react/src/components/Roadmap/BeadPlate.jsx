import { memo, useEffect, useRef } from 'react';
import { ROADMAP_ROWS, buildGridMatrix } from './roadmapUtils';
import { BeadRoadCell } from './RoadCell';

export const BeadPlate = memo(function BeadPlate({ beadPlate = [], minCols = 14, compact = false }) {
  const scrollRef = useRef(null);
  const matrix = buildGridMatrix(beadPlate, minCols, ROADMAP_ROWS);
  const latestRound = beadPlate.length > 0 ? beadPlate[beadPlate.length - 1]?.roundNumber : null;

  useEffect(() => {
    const el = scrollRef.current;
    if (el && beadPlate.length > 0) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [beadPlate.length]);

  return (
    <div
      className={`bg-white rounded-[14px] border border-gray-300 shadow-[0_8px_24px_rgba(0,0,0,0.45)] overflow-hidden ${
        compact ? 'p-[3px]' : 'p-[4px] xl:p-[6px]'
      }`}
      aria-label="Bead Plate"
    >
      <div
        ref={scrollRef}
        className="w-full overflow-x-auto rm-scroll-hide bg-white border border-gray-300 rounded-[10px]"
      >
        <div className="inline-flex min-w-full gap-[1px] bg-gray-200">
          {matrix.map((colCells, cIdx) => (
            <div
              key={cIdx}
              className={`grid gap-[1px] flex-1 shrink-0 ${
                compact
                  ? 'grid-rows-[repeat(6,13px)] min-w-[13px]'
                  : 'grid-rows-[repeat(6,17px)] min-w-[17px] xl:grid-rows-[repeat(6,19px)] xl:min-w-[19px]'
              }`}
            >
              {colCells.map((cell, rIdx) => (
                <div key={rIdx} className="bg-white flex items-center justify-center">
                  <BeadRoadCell
                    cell={cell}
                    size={compact ? 'sm' : 'md'}
                    isLatest={Boolean(cell && cell.roundNumber === latestRound)}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});
