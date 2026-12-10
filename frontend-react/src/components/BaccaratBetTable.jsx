import { memo } from 'react';
import { Users } from 'lucide-react';
import { formatCredits, getCardDisplay, calculateCardTotalDisplay } from '../utils/baccarat';

const LEFT_SIDES = [
  {
    type: 'PLAYER_PAIR',
    label: 'PLAYER PAIR',
    odds: '11:1',
    tone: 'blue',
    mobilePos: 'col-start-1 row-start-2 rounded-[4px] py-1.5 px-1',
    toneCls: 'bg-gradient-to-b from-[#102a70]/90 to-[#0a1a46]/95 border-blue-400/35',
    bettingCls: 'from-blue-700 to-blue-800',
  },
  {
    type: 'PLAYER_BONUS',
    label: 'PLAYER BONUS',
    odds: '',
    tone: 'blue',
    mobilePos: 'col-start-2 row-start-2 rounded-[4px] py-1.5 px-1',
    toneCls: 'bg-gradient-to-b from-[#102a70]/90 to-[#0a1a46]/95 border-blue-400/35',
    bettingCls: 'from-blue-700 to-blue-800',
  },
  {
    type: 'PERFECT_PAIR',
    label: 'PERFECT PAIR',
    odds: '25:1',
    tone: 'bronze',
    mobilePos: 'col-start-1 col-end-3 row-start-1 rounded-tl-[12px] rounded-tr-[4px] rounded-b-[4px] py-1 px-1.5',
    toneCls: 'bg-gradient-to-b from-[#5c361a]/90 to-[#3a2210]/95 border-amber-600/35',
    bettingCls: 'from-[#a16227] to-[#784418]',
  },
];

const RIGHT_SIDES = [
  {
    type: 'BANKER_PAIR',
    label: 'BANKER PAIR',
    odds: '11:1',
    tone: 'red',
    mobilePos: 'col-start-4 row-start-2 rounded-[4px] py-1.5 px-1',
    toneCls: 'bg-gradient-to-b from-[#6e0e16]/90 to-[#44080e]/95 border-red-400/35',
    bettingCls: 'from-red-700 to-red-800',
  },
  {
    type: 'BANKER_BONUS',
    label: 'BANKER BONUS',
    odds: '',
    tone: 'red',
    mobilePos: 'col-start-3 row-start-2 rounded-[4px] py-1.5 px-1',
    toneCls: 'bg-gradient-to-b from-[#6e0e16]/90 to-[#44080e]/95 border-red-400/35',
    bettingCls: 'from-red-700 to-red-800',
  },
  {
    type: 'EITHER_PAIR',
    label: 'EITHER PAIR',
    odds: '5:1',
    tone: 'bronze',
    mobilePos: 'col-start-3 col-end-5 row-start-1 rounded-tl-[4px] rounded-tr-[12px] rounded-b-[4px] py-1 px-1.5',
    toneCls: 'bg-gradient-to-b from-[#5c361a]/90 to-[#3a2210]/95 border-amber-600/35',
    bettingCls: 'from-[#a16227] to-[#784418]',
  },
];

function MiniBoxCards({ cards = [], isPlayer = false }) {
  if (!cards || cards.length === 0) return null;
  return (
    <div
      className={`w-full flex items-end gap-0.5 md:gap-1 min-h-[30px] md:min-h-[42px] ${
        isPlayer ? 'flex-row-reverse justify-start' : 'flex-row justify-start'
      }`}
    >
      {cards.map((c, idx) => {
        const { rank, suit, isRed } = getCardDisplay(c);
        const isLandscape = idx === 2;
        return (
          <div key={`${c.rank}-${c.suit}-${idx}`} className="[animation:dhsMiniPop_320ms_cubic-bezier(0.22,1,0.36,1)_both]">
            <div
              className={`rounded-[4px] md:rounded-[5px] bg-gradient-to-b from-white to-slate-50 border border-slate-300 shadow-[0_3px_8px_rgba(0,0,0,0.45)] flex items-center justify-center p-[1px] md:p-[2px] font-black ${
                isRed ? 'text-red-600' : 'text-gray-900'
              } ${
                isLandscape
                  ? 'w-[30px] h-[22px] md:w-[42px] md:h-[30px] flex-row gap-[2px] md:gap-[3px]'
                  : 'w-[22px] h-[30px] md:w-[30px] md:h-[42px] flex-col gap-[1px] md:gap-[2px]'
              }`}
            >
              <span className="text-[0.66rem] md:text-[0.88rem] font-black leading-none tracking-tight">{rank}</span>
              <span className="text-[0.68rem] md:text-[0.92rem] leading-none">{suit}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export const BaccaratBetTable = memo(function BaccaratBetTable({
  currentBets = [],
  gameState,
  visiblePlayerCards,
  visibleBankerCards,
  allCardsDealt = true,
  disabled,
  onPlaceBet,
}) {
  const stakeFor = (betType) =>
    currentBets
      .filter((b) => b.betType === betType && b.status === 'ACCEPTED')
      .reduce((sum, b) => sum + b.stakeMinor, 0);

  const playerCards = visiblePlayerCards ?? gameState?.playerCards ?? [];
  const bankerCards = visibleBankerCards ?? gameState?.bankerCards ?? [];
  const pScore = playerCards.length > 0 ? calculateCardTotalDisplay(playerCards) : null;
  const bScore = bankerCards.length > 0 ? calculateCardTotalDisplay(bankerCards) : null;
  const winner = gameState?.phase === 'RESULT_DISPLAY' && allCardsDealt ? gameState?.result : null;
  const isBetting = gameState?.phase === 'BETTING_OPEN';

  const pStake = stakeFor('PLAYER');
  const bStake = stakeFor('BANKER');
  const tStake = stakeFor('TIE');
  const totalMain = pStake + bStake + tStake;
  const pPct = totalMain > 0 ? Math.round((pStake / totalMain) * 100) : 0;
  const bPct = totalMain > 0 ? Math.round((bStake / totalMain) * 100) : 0;
  const tPct = totalMain > 0 ? Math.round((tStake / totalMain) * 100) : 0;

  return (
    <div className="w-full">
      {/* Main 3-Part Betting Grid (2-4-3 on mobile, Left-Center-Right on desktop) */}
      <div className="w-full grid grid-cols-4 md:grid-cols-[76px_1fr_76px] grid-rows-[auto_auto_auto] md:grid-rows-1 gap-1 md:gap-[5px] items-stretch">
        {/* Left Side Bets */}
        <div className="contents md:grid md:grid-rows-3 md:gap-1">
          {LEFT_SIDES.map((s) => {
            const stake = stakeFor(s.type);
            const isSideWin = winner === 'PLAYER' && s.type === 'PLAYER_BONUS';
            return (
              <button
                key={s.type}
                type="button"
                disabled={disabled}
                onClick={() => onPlaceBet(s.type)}
                className={`${s.mobilePos} md:col-auto md:row-auto md:rounded-[6px] md:p-[5px_4px] border text-white flex flex-col items-center justify-center gap-[1px] cursor-pointer relative transition-all duration-150 select-none [-webkit-tap-highlight-color:transparent] focus:outline-none disabled:opacity-90 disabled:cursor-not-allowed hover:enabled:border-[#fde047] ${
                  isSideWin
                    ? 'bg-gradient-to-b from-blue-600 to-blue-700 border-blue-300 shadow-[0_0_18px_rgba(59,130,246,0.85)]'
                    : isBetting
                    ? `bg-gradient-to-b ${s.bettingCls} border-white/25`
                    : s.toneCls
                } ${stake > 0 ? 'ring-1 ring-blue-300' : ''}`}
              >
                <span className="text-[0.55rem] sm:text-[0.62rem] font-extrabold text-center leading-[1.15] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                  {s.label}
                </span>
                {s.odds && <span className="text-[0.55rem] sm:text-[0.6rem] opacity-80">{s.odds}</span>}
                {stake > 0 && (
                  <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none px-2 py-[1px] rounded-full bg-yellow-400/95 text-[#1a0709] text-[0.66rem] font-black shadow-[0_3px_10px_rgba(0,0,0,0.65)] ring-1 ring-yellow-200">
                    {formatCredits(stake)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Center PLAYER / TIE / BANKER */}
        <div className="col-span-4 row-start-3 md:col-auto md:row-auto w-full min-w-0 grid grid-cols-[minmax(0,1fr)_76px_minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_96px_minmax(0,1fr)] md:grid-cols-[1fr_104px_1fr] h-[108px] md:h-[154px] rounded-[4px_4px_12px_12px] md:rounded-[8px] overflow-hidden bg-transparent">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onPlaceBet('PLAYER')}
            className={`z-[1] -mr-[38px] pr-[42px] md:-mr-[48px] md:pr-[56px] rounded-[6px_0_0_12px] border-0 text-white p-[5px_6px] md:p-[10px_8px] flex flex-col items-center justify-between cursor-pointer relative select-none [-webkit-tap-highlight-color:transparent] focus:outline-none disabled:opacity-90 disabled:cursor-not-allowed transition-colors duration-200 ${
              winner === 'PLAYER' || isBetting
                ? 'bg-gradient-to-b from-blue-700 to-blue-800'
                : 'bg-gradient-to-b from-[#0b1c47] to-[#071330]'
            }`}
          >
            <div className="text-left w-full drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
              <div className="font-black text-[0.9rem] md:text-[1.1rem] leading-[1.05] tracking-[0.04em]">PLAYER</div>
              <div className="text-[0.62rem] md:text-[0.72rem] opacity-85">1:1</div>
            </div>
            {pStake > 0 && (
              <span className="absolute top-[42%] left-[40%] -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none px-2.5 py-[2px] rounded-full bg-yellow-400/95 text-[#1a0709] text-[0.7rem] font-black shadow-[0_3px_10px_rgba(0,0,0,0.65)] ring-1 ring-yellow-200">
                {formatCredits(pStake)}
              </span>
            )}
            {playerCards.length > 0 ? (
              <div className="w-full flex flex-col items-end gap-[2px] md:gap-[3px] mt-[1px]">
                {pScore !== null && (
                  <div
                    key={`ps-${pScore}`}
                    className={`w-[28px] h-[24px] md:w-[36px] md:h-[32px] text-[0.95rem] md:text-[1.15rem] rounded-[7px] font-black text-white flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.5)] [animation:sbScorePop_260ms_cubic-bezier(0.22,1,0.36,1)_both] ${
                      winner === 'TIE' ? 'bg-green-600 border border-white/45' : 'bg-white/15 border border-white/25'
                    }`}
                  >
                    {pScore}
                  </div>
                )}
                <MiniBoxCards cards={playerCards} isPlayer />
              </div>
            ) : (
              <div className="w-full flex flex-col gap-0.5 text-[0.62rem] text-white/85">
                <div className="flex items-center gap-1">
                  <Users size={10} /> <span>₹ {formatCredits(pStake)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="flex-1 h-[5px] rounded-full bg-black/45 overflow-hidden">
                    <div className="h-full rounded-full bg-blue-400" style={{ width: `${pPct}%` }} />
                  </div>
                  <span>{pPct}%</span>
                </div>
              </div>
            )}
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onPlaceBet('TIE')}
            className={`z-[5] isolate mt-2.5 md:mt-3 rounded-t-[24px] md:rounded-t-[26px] border-t-[1.5px] border-x border-green-300/45 shadow-[0_0_0_3px_rgba(12,4,5,0.88)] text-white p-[8px_4px] md:p-[14px_6px_8px] flex flex-col items-center justify-between cursor-pointer relative select-none [-webkit-tap-highlight-color:transparent] focus:outline-none disabled:opacity-90 disabled:cursor-not-allowed transition-colors duration-200 ${
              winner === 'TIE' || isBetting
                ? 'bg-gradient-to-b from-emerald-600 to-emerald-800'
                : 'bg-gradient-to-b from-[#07321d] to-[#041f12]'
            }`}
          >
            <div className="text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
              <div className="font-black text-[0.88rem] md:text-[1rem] tracking-[0.04em]">TIE</div>
              <div className="text-[0.62rem] md:text-[0.72rem] opacity-85">8:1</div>
            </div>
            {tStake > 0 && (
              <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none px-2 py-[1px] rounded-full bg-yellow-400/95 text-[#1a0709] text-[0.68rem] font-black shadow-[0_3px_10px_rgba(0,0,0,0.65)] ring-1 ring-yellow-200">
                {formatCredits(tStake)}
              </span>
            )}
            <div className="w-full flex flex-col items-center gap-0.5 text-[0.62rem] text-white/85">
              <span>₹ {formatCredits(tStake)}</span>
              <div className="w-full flex items-center gap-1">
                <div className="flex-1 h-[5px] rounded-full bg-black/45 overflow-hidden">
                  <div className="h-full rounded-full bg-emerald-400" style={{ width: `${tPct}%` }} />
                </div>
                <span>{tPct}%</span>
              </div>
            </div>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onPlaceBet('BANKER')}
            className={`z-[1] -ml-[38px] pl-[42px] md:-ml-[48px] md:pl-[56px] rounded-[0_6px_12px_0] border-0 text-white p-[5px_6px] md:p-[10px_8px] flex flex-col items-center justify-between cursor-pointer relative select-none [-webkit-tap-highlight-color:transparent] focus:outline-none disabled:opacity-90 disabled:cursor-not-allowed transition-colors duration-200 ${
              winner === 'BANKER' || isBetting
                ? 'bg-gradient-to-b from-red-600 to-red-800'
                : 'bg-gradient-to-b from-[#42090d] to-[#2b0508]'
            }`}
          >
            <div className="text-right w-full drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
              <div className="font-black text-[0.9rem] md:text-[1.1rem] leading-[1.05] tracking-[0.04em]">BANKER</div>
              <div className="text-[0.62rem] md:text-[0.72rem] opacity-85">0.95:1</div>
            </div>
            {bStake > 0 && (
              <span className="absolute top-[42%] left-[60%] -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none px-2.5 py-[2px] rounded-full bg-yellow-400/95 text-[#1a0709] text-[0.7rem] font-black shadow-[0_3px_10px_rgba(0,0,0,0.65)] ring-1 ring-yellow-200">
                {formatCredits(bStake)}
              </span>
            )}
            {bankerCards.length > 0 ? (
              <div className="w-full flex flex-col items-start gap-[2px] md:gap-[3px] mt-[1px]">
                {bScore !== null && (
                  <div
                    key={`bs-${bScore}`}
                    className={`w-[28px] h-[24px] md:w-[36px] md:h-[32px] text-[0.95rem] md:text-[1.15rem] rounded-[7px] font-black text-white flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.5)] [animation:sbScorePop_260ms_cubic-bezier(0.22,1,0.36,1)_both] ${
                      winner === 'TIE' ? 'bg-green-600 border border-white/45' : 'bg-white/15 border border-white/25'
                    }`}
                  >
                    {bScore}
                  </div>
                )}
                <MiniBoxCards cards={bankerCards} />
              </div>
            ) : (
              <div className="w-full flex flex-col items-end gap-0.5 text-[0.62rem] text-white/85">
                <div className="flex items-center gap-1">
                  <Users size={10} /> <span>₹ {formatCredits(bStake)}</span>
                </div>
                <div className="w-full flex items-center gap-1.5">
                  <div className="flex-1 h-[5px] rounded-full bg-black/45 overflow-hidden">
                    <div className="h-full rounded-full bg-red-400" style={{ width: `${bPct}%` }} />
                  </div>
                  <span>{bPct}%</span>
                </div>
              </div>
            )}
          </button>
        </div>

        {/* Right Side Bets */}
        <div className="contents md:grid md:grid-rows-3 md:gap-1">
          {RIGHT_SIDES.map((s) => {
            const stake = stakeFor(s.type);
            const isSideWin = winner === 'BANKER' && s.type === 'BANKER_BONUS';
            return (
              <button
                key={s.type}
                type="button"
                disabled={disabled}
                onClick={() => onPlaceBet(s.type)}
                className={`${s.mobilePos} md:col-auto md:row-auto md:rounded-[6px] md:p-[5px_4px] border text-white flex flex-col items-center justify-center gap-[1px] cursor-pointer relative transition-all duration-150 select-none [-webkit-tap-highlight-color:transparent] focus:outline-none disabled:opacity-90 disabled:cursor-not-allowed hover:enabled:border-[#fde047] ${
                  isSideWin
                    ? 'bg-gradient-to-b from-red-600 to-red-700 border-red-300 shadow-[0_0_18px_rgba(239,68,68,0.85)]'
                    : isBetting
                    ? `bg-gradient-to-b ${s.bettingCls} border-white/25`
                    : s.toneCls
                } ${stake > 0 ? 'ring-1 ring-red-300' : ''}`}
              >
                <span className="text-[0.55rem] sm:text-[0.62rem] font-extrabold text-center leading-[1.15] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                  {s.label}
                </span>
                {s.odds && <span className="text-[0.55rem] sm:text-[0.6rem] opacity-80">{s.odds}</span>}
                {stake > 0 && (
                  <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none px-2 py-[1px] rounded-full bg-yellow-400/95 text-[#1a0709] text-[0.66rem] font-black shadow-[0_3px_10px_rgba(0,0,0,0.65)] ring-1 ring-yellow-200">
                    {formatCredits(stake)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
});
