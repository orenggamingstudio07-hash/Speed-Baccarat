import { memo } from 'react';
import { Lock } from 'lucide-react';
import { formatCredits } from '../utils/baccarat';

const SAGE_BG = 'bg-[#9ec296] hover:enabled:brightness-95';
const TAN_BG = 'bg-[#cbb799] hover:enabled:brightness-95';

function StakeBadge({ stake }) {
  if (!stake || stake <= 0) return null;
  return (
    <span className="absolute top-1.5 right-2 z-20 pointer-events-none px-2 py-[1px] rounded-full bg-amber-400 text-slate-950 text-[0.7rem] font-black shadow-md ring-1 ring-amber-200">
      {formatCredits(stake)}
    </span>
  );
}

export const BaccaratBetTable = memo(function BaccaratBetTable({
  currentBets = [],
  gameState,
  allCardsDealt = true,
  disabled,
  onPlaceBet,
}) {
  const stakeFor = (betType) =>
    currentBets
      .filter((b) => b.betType === betType && b.status === 'ACCEPTED')
      .reduce((sum, b) => sum + b.stakeMinor, 0);

  const winner = gameState?.phase === 'RESULT_DISPLAY' && allCardsDealt ? gameState?.result : null;

  const pStake = stakeFor('PLAYER');
  const bStake = stakeFor('BANKER');
  const tStake = stakeFor('TIE');
  const ppStake = stakeFor('PLAYER_PAIR');
  const bpStake = stakeFor('BANKER_PAIR');
  const epStake = stakeFor('EITHER_PAIR');
  const perfStake = stakeFor('PERFECT_PAIR');
  const pbStake = stakeFor('PLAYER_BONUS');
  const bbStake = stakeFor('BANKER_BONUS');

  const btnBase =
    'relative rounded-md border border-black/10 text-slate-900 flex flex-col items-center justify-center cursor-pointer transition-all select-none [-webkit-tap-highlight-color:transparent] focus:outline-none disabled:cursor-not-allowed';

  return (
    <div className="w-full bg-slate-200/90 border border-slate-300 rounded-xl p-2 sm:p-2.5 relative shadow-sm">
      {/* Row 1: PLAYER (A) | Diamond TIE | BANKER (B) */}
      <div className="relative grid grid-cols-2 gap-1.5 sm:gap-2 mb-1.5 sm:mb-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onPlaceBet('PLAYER')}
          className={`${btnBase} ${SAGE_BG} h-[108px] sm:h-[126px] pr-8 ${
            winner === 'PLAYER' ? 'ring-2 ring-emerald-700 brightness-105' : ''
          }`}
        >
          <span className="text-[0.78rem] sm:text-[0.85rem] font-semibold tracking-wide text-slate-800">
            PLAYER
          </span>
          <span className="text-[1.75rem] sm:text-[2.1rem] font-black leading-tight text-slate-950">
            A
          </span>
          <span className="text-[0.72rem] sm:text-[0.78rem] font-medium text-slate-800">1:1</span>
          <StakeBadge stake={pStake} />
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onPlaceBet('BANKER')}
          className={`${btnBase} ${TAN_BG} h-[108px] sm:h-[126px] pl-8 ${
            winner === 'BANKER' ? 'ring-2 ring-amber-800 brightness-105' : ''
          }`}
        >
          <span className="text-[0.78rem] sm:text-[0.85rem] font-semibold tracking-wide text-slate-800">
            BANKER
          </span>
          <span className="text-[1.75rem] sm:text-[2.1rem] font-black leading-tight text-slate-950">
            B
          </span>
          <span className="text-[0.72rem] sm:text-[0.78rem] font-medium text-slate-800">0.95:1</span>
          <StakeBadge stake={bStake} />
        </button>

        {/* Center Rotated Diamond TIE */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => onPlaceBet('TIE')}
          aria-label="TIE"
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-[68px] h-[68px] sm:w-[80px] sm:h-[80px] rotate-45 rounded-lg bg-slate-200 border-2 border-slate-300 shadow-md flex items-center justify-center cursor-pointer transition-all hover:enabled:bg-slate-100 disabled:cursor-not-allowed ${
            winner === 'TIE' ? 'ring-2 ring-emerald-600 bg-emerald-100' : ''
          }`}
        >
          <div className="-rotate-45 flex flex-col items-center justify-center text-slate-900">
            <span className="text-[0.85rem] sm:text-[0.98rem] font-black tracking-wide leading-tight">
              TIE
            </span>
            <span className="text-[0.68rem] sm:text-[0.74rem] font-semibold text-slate-700">8:1</span>
            {tStake > 0 && (
              <span className="mt-0.5 px-1.5 py-[0.5px] rounded-full bg-amber-400 text-slate-950 text-[0.62rem] font-black">
                {formatCredits(tStake)}
              </span>
            )}
          </div>
        </button>
      </div>

      {/* Row 2: PLAYER PAIR | BANKER PAIR */}
      <div className="grid grid-cols-2 gap-1.5 sm:gap-2 mb-1.5 sm:mb-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onPlaceBet('PLAYER_PAIR')}
          className={`${btnBase} ${SAGE_BG} h-[56px] sm:h-[64px]`}
        >
          <span className="text-[0.74rem] sm:text-[0.82rem] font-semibold text-slate-900">PLAYER PAIR</span>
          <span className="text-[0.68rem] sm:text-[0.75rem] font-medium text-slate-800">11:1</span>
          <StakeBadge stake={ppStake} />
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onPlaceBet('BANKER_PAIR')}
          className={`${btnBase} ${TAN_BG} h-[56px] sm:h-[64px]`}
        >
          <span className="text-[0.74rem] sm:text-[0.82rem] font-semibold text-slate-900">BANKER PAIR</span>
          <span className="text-[0.68rem] sm:text-[0.75rem] font-medium text-slate-800">11:1</span>
          <StakeBadge stake={bpStake} />
        </button>
      </div>

      {/* Row 3: EITHER PAIR | PERFECT PAIR */}
      <div className="grid grid-cols-2 gap-1.5 sm:gap-2 mb-1.5 sm:mb-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onPlaceBet('EITHER_PAIR')}
          className={`${btnBase} ${TAN_BG} h-[56px] sm:h-[64px]`}
        >
          <span className="text-[0.74rem] sm:text-[0.82rem] font-semibold text-slate-900">EITHER PAIR</span>
          <span className="text-[0.68rem] sm:text-[0.75rem] font-medium text-slate-800">5:1</span>
          <StakeBadge stake={epStake} />
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onPlaceBet('PERFECT_PAIR')}
          className={`${btnBase} ${SAGE_BG} h-[56px] sm:h-[64px]`}
        >
          <span className="text-[0.74rem] sm:text-[0.82rem] font-semibold text-slate-900">PERFECT PAIR</span>
          <span className="text-[0.68rem] sm:text-[0.75rem] font-medium text-slate-800">25:1</span>
          <StakeBadge stake={perfStake} />
        </button>
      </div>

      {/* Row 4: PLAYER BONUS | BANKER BONUS */}
      <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onPlaceBet('PLAYER_BONUS')}
          className={`${btnBase} ${SAGE_BG} h-[44px] sm:h-[50px] ${
            winner === 'PLAYER' ? 'ring-2 ring-emerald-700' : ''
          }`}
        >
          <span className="text-[0.72rem] sm:text-[0.8rem] font-semibold text-slate-900">PLAYER BONUS</span>
          <StakeBadge stake={pbStake} />
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onPlaceBet('BANKER_BONUS')}
          className={`${btnBase} ${TAN_BG} h-[44px] sm:h-[50px] ${
            winner === 'BANKER' ? 'ring-2 ring-amber-800' : ''
          }`}
        >
          <span className="text-[0.72rem] sm:text-[0.8rem] font-semibold text-slate-900">BANKER BONUS</span>
          <StakeBadge stake={bbStake} />
        </button>
      </div>

      {/* Lock indicator when betting is closed */}
      {disabled && (
        <div
          className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none bg-white/15 rounded-xl"
          aria-hidden="true"
        >
          <div className="w-10 h-10 rounded-full bg-white/95 shadow-lg flex items-center justify-center text-slate-500">
            <Lock size={18} />
          </div>
        </div>
      )}
    </div>
  );
});
