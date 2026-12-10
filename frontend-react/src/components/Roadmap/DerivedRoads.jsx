import { memo, useEffect, useRef } from 'react';
import { ROADMAP_ROWS, buildGridMatrix } from './roadmapUtils';
import { DerivedRoadCell } from './RoadCell';

export const DerivedRoadGrid = memo(function DerivedRoadGrid({ cells = [], kind, label, minCols = 10, compact = false }) {
  const scrollRef = useRef(null);
  const matrix = buildGridMatrix(cells, minCols, ROADMAP_ROWS);
  const latestIdx = cells.length - 1;

  useEffect(() => {
    const el = scrollRef.current;
    if (el && cells.length > 0) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [cells.length]);

  return (
    <div
      ref={scrollRef}
      className="w-full overflow-x-auto rm-scroll-hide bg-white border border-gray-300 rounded-[6px] min-w-0"
      aria-label={label}
    >
      <div className="inline-flex min-w-full gap-[1px] bg-gray-200">
        {matrix.map((colCells, cIdx) => (
          <div
            key={cIdx}
            className={`grid gap-[1px] flex-1 shrink-0 ${
              compact
                ? 'grid-rows-[repeat(6,10px)] min-w-[10px]'
                : 'grid-rows-[repeat(6,11px)] min-w-[11px] xl:grid-rows-[repeat(6,12px)] xl:min-w-[12px]'
            }`}
          >
            {colCells.map((cell, rIdx) => (
              <div key={rIdx} className="bg-white flex items-center justify-center">
                <DerivedRoadCell
                  cell={cell}
                  kind={kind}
                  isLatest={Boolean(cell && latestIdx >= 0 && cells[latestIdx] === cell)}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
});

export const DerivedRoads = memo(function DerivedRoads({ bigEyeBoy = [], smallRoad = [], cockroachRoad = [], compact = false }) {
  return (
    <div className="grid grid-cols-3 gap-1 w-full min-w-0">
      <DerivedRoadGrid cells={bigEyeBoy} kind="bigEyeBoy" label="Big Eye Boy" compact={compact} />
      <DerivedRoadGrid cells={smallRoad} kind="smallRoad" label="Small Road" compact={compact} />
      <DerivedRoadGrid cells={cockroachRoad} kind="cockroachRoad" label="Cockroach Road" compact={compact} />
    </div>
  );
});
