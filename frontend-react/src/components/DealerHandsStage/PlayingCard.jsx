import { getCardDisplay } from '../../utils/baccarat';

export function PlayingCard({ card, rotated = null }) {
  const { rank, suit, isRed } = getCardDisplay(card);
  const rotateCls =
    rotated === 'player' ? '-rotate-90' : rotated === 'banker' ? 'rotate-90' : '';

  return (
    <div
      className={`w-[40px] h-[56px] md:w-[60px] md:h-[86px] rounded-[7px] bg-white border border-slate-300 shadow-[0_6px_14px_rgba(0,0,0,0.48)] flex flex-col justify-between p-[3px_4px] md:p-[4px_6px] font-black relative select-none ${
        isRed ? 'text-red-600' : 'text-gray-900'
      } ${rotateCls}`}
      aria-label={`${rank} of ${card?.suit}`}
    >
      <div className="flex items-center justify-between text-[0.92rem] md:text-[1.22rem] font-black leading-none">
        <span>{rank}</span>
        <span className="text-[0.8rem] md:text-[0.92rem]">{suit}</span>
      </div>
      <div
        className="self-center w-5 md:w-6 h-2.5 md:h-3 opacity-65"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, rgba(100,116,139,0.55) 0px, rgba(100,116,139,0.55) 1.5px, transparent 1.5px, transparent 3px)',
        }}
        aria-hidden="true"
      />
      <div className="flex items-center justify-between text-[0.92rem] md:text-[1.22rem] font-black leading-none rotate-180">
        <span>{rank}</span>
        <span className="text-[0.8rem] md:text-[0.92rem]">{suit}</span>
      </div>
    </div>
  );
}
