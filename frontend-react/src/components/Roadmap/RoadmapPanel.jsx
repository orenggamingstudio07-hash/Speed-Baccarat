import { memo, useState } from 'react';
import { resolveRoadmapData } from './roadmapEngine';
import { RoadmapHeader } from './RoadmapHeader';
import { BeadPlate } from './BeadPlate';
import { BigRoad } from './BigRoad';
import { DerivedRoads } from './DerivedRoads';

const MOBILE_TABS = [
  { id: 'bead', label: 'Bead Plate' },
  { id: 'big', label: 'Big Road' },
  { id: 'derived', label: 'Derived Roads' },
];

export const RoadmapPanel = memo(function RoadmapPanel({ roadmaps, wsConnected = true, onOpenMyBets }) {
  const [mobileTab, setMobileTab] = useState('big');
  const [activeProbe, setActiveProbe] = useState(null);

  const data = resolveRoadmapData(roadmaps);

  return (
    <div className="col-span-2 row-start-1 xl:col-auto xl:row-auto min-w-0 w-full flex flex-col gap-1">
      <RoadmapHeader
        totalRounds={data.totalRounds}
        playerWins={data.playerWins}
        bankerWins={data.bankerWins}
        ties={data.ties}
        playerPairCount={data.playerPairCount}
        bankerPairCount={data.bankerPairCount}
        askPlayer={data.askPlayer}
        askBanker={data.askBanker}
        activeProbe={activeProbe}
        onToggleProbe={setActiveProbe}
        onOpenMyBets={onOpenMyBets}
      />

      {/* Mobile Tab Switcher */}
      <div className="flex xl:hidden items-center gap-1" role="tablist" aria-label="Roadmap views">
        {MOBILE_TABS.map((t) => {
          const isActive = mobileTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setMobileTab(t.id)}
              className={`flex-1 py-[3px] px-2 rounded-[8px] text-[0.62rem] font-extrabold border cursor-pointer transition-colors ${
                isActive
                  ? 'bg-yellow-500/25 border-yellow-400 text-[#fde047]'
                  : 'bg-black/45 border-white/15 text-white/75 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Mobile Active Roadmap View (non-compressed, horizontally scrollable) */}
      <div className="block xl:hidden">
        {mobileTab === 'bead' && <BeadPlate beadPlate={data.beadPlate} minCols={24} compact />}
        {mobileTab === 'big' && (
          <BigRoad
            bigRoadCells={data.bigRoadCells}
            leadingTies={data.leadingTies}
            minCols={26}
            compact
          />
        )}
        {mobileTab === 'derived' && (
          <div className="bg-white rounded-[14px] border border-gray-300 p-[4px] shadow-[0_8px_24px_rgba(0,0,0,0.45)] overflow-hidden">
            <DerivedRoads
              bigEyeBoy={data.bigEyeBoy}
              smallRoad={data.smallRoad}
              cockroachRoad={data.cockroachRoad}
              compact
            />
          </div>
        )}
      </div>

      {/* Desktop Combined Board: Big Road upper + 3 equal Derived Roads below */}
      <div className="hidden xl:flex flex-col gap-1 bg-white rounded-[14px] border border-gray-300 p-[5px] shadow-[0_8px_24px_rgba(0,0,0,0.45)] overflow-hidden">
        <BigRoad
          bigRoadCells={data.bigRoadCells}
          leadingTies={data.leadingTies}
          minCols={18}
          embedded
        />
        <DerivedRoads
          bigEyeBoy={data.bigEyeBoy}
          smallRoad={data.smallRoad}
          cockroachRoad={data.cockroachRoad}
        />
      </div>

      <div className="hidden xl:flex justify-between items-center gap-2 text-[0.68rem]">
        <span className={`font-extrabold ${wsConnected ? 'text-emerald-400' : 'text-red-400'}`}>
          {wsConnected ? '● LIVE' : '● RECONNECTING'}
        </span>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-black/60 border border-white/20 text-[0.62rem] font-extrabold text-white/85">
          NO COMM.
        </span>
      </div>
    </div>
  );
});
