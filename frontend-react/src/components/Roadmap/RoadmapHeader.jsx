import { RoadmapProbe } from './RoadmapProbe';

export function RoadmapHeader({
  totalRounds = 0,
  playerWins = 0,
  bankerWins = 0,
  ties = 0,
  playerPairCount = 0,
  bankerPairCount = 0,
  askPlayer,
  askBanker,
  activeProbe,
  onToggleProbe,
  onOpenMyBets,
}) {
  return (
    <div className="w-full flex items-center justify-between gap-1.5 text-[0.6rem] xl:text-[0.68rem] font-extrabold text-white bg-black/55 px-2 py-1 rounded-[10px] border border-white/15">
      <div className="flex items-center gap-1.5 xl:gap-2 min-w-0 overflow-x-auto rm-scroll-hide">
        <span className="tabular-nums text-white/95 shrink-0">#{totalRounds}</span>

        <span className="inline-flex items-center gap-1 shrink-0" title="Player Wins">
          <span className="w-[14px] h-[14px] rounded-full text-[0.55rem] inline-flex items-center justify-center text-white bg-blue-600">
            P
          </span>
          {playerWins}
        </span>

        <span className="inline-flex items-center gap-1 shrink-0" title="Banker Wins">
          <span className="w-[14px] h-[14px] rounded-full text-[0.55rem] inline-flex items-center justify-center text-white bg-red-600">
            B
          </span>
          {bankerWins}
        </span>

        <span className="inline-flex items-center gap-1 shrink-0" title="Ties">
          <span className="w-[14px] h-[14px] rounded-full text-[0.55rem] inline-flex items-center justify-center text-white bg-green-600">
            T
          </span>
          {ties}
        </span>

        <span className="hidden sm:inline-flex items-center gap-1 shrink-0" title="Player Pair Count">
          <span className="relative w-[13px] h-[13px] rounded-full bg-gray-300 inline-block">
            <span className="absolute -bottom-[1px] -right-[1px] w-[5px] h-[5px] rounded-full bg-blue-600 ring-1 ring-white" />
          </span>
          {playerPairCount}
        </span>

        <span className="hidden sm:inline-flex items-center gap-1 shrink-0" title="Banker Pair Count">
          <span className="relative w-[13px] h-[13px] rounded-full bg-gray-300 inline-block">
            <span className="absolute -top-[1px] -left-[1px] w-[5px] h-[5px] rounded-full bg-red-600 ring-1 ring-white" />
          </span>
          {bankerPairCount}
        </span>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <RoadmapProbe
          askPlayer={askPlayer}
          askBanker={askBanker}
          activeProbe={activeProbe}
          onToggleProbe={onToggleProbe}
        />
        {onOpenMyBets && (
          <button
            type="button"
            onClick={onOpenMyBets}
            className="xl:hidden px-2 py-[2px] text-[0.6rem] rounded-[6px] bg-white/10 border border-yellow-500/30 text-white cursor-pointer hover:bg-yellow-500/15"
          >
            My Bets
          </button>
        )}
      </div>
    </div>
  );
}
