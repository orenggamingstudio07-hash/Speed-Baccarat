import { formatCredits } from '../utils/baccarat';
import { resolveRoadmapData } from './Roadmap/roadmapEngine';
import { BeadPlate } from './Roadmap/BeadPlate';
import { RoadmapPanel } from './Roadmap/RoadmapPanel';

export function BeadRoadBoard({ roadmaps, balanceMinor = 0, totalBetMinor = 0 }) {
  const data = resolveRoadmapData(roadmaps);

  return (
    <div className="hidden xl:flex min-w-0 w-full flex-col gap-1.5">
      <BeadPlate beadPlate={data.beadPlate} minCols={12} />

      {/* Desktop Balance Bar */}
      <div className="grid grid-cols-2 bg-[#0f0506]/85 border border-white/15 rounded-[8px] overflow-hidden">
        <div className="px-2.5 py-1.5 flex flex-col gap-0.5">
          <span className="text-[0.62rem] text-white/70 tracking-[0.06em] uppercase">BALANCE</span>
          <span className="text-[0.85rem] font-extrabold text-white tabular-nums">
            ₹ {formatCredits(balanceMinor)}
          </span>
        </div>
        <div className="px-2.5 py-1.5 flex flex-col gap-0.5 border-l border-white/15">
          <span className="text-[0.62rem] text-white/70 tracking-[0.06em] uppercase">TOTAL BET</span>
          <span className="text-[0.85rem] font-extrabold text-white tabular-nums">
            ₹ {formatCredits(totalBetMinor)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function BigRoadBoard({ roadmaps, wsConnected, onOpenMyBets }) {
  return <RoadmapPanel roadmaps={roadmaps} wsConnected={wsConnected} onOpenMyBets={onOpenMyBets} />;
}

export function RoadmapsPanel({ roadmaps, onOpenMyBets }) {
  return <RoadmapPanel roadmaps={roadmaps} wsConnected onOpenMyBets={onOpenMyBets} />;
}
