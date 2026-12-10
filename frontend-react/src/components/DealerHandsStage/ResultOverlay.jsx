export function ResultOverlay({ result, visible }) {
  if (!visible || !result) return null;
  const label = result === 'TIE' ? 'TIE' : `${result} WINS`;
  const bgCls =
    result === 'PLAYER'
      ? 'bg-gradient-to-br from-blue-600/95 to-blue-700/95'
      : result === 'BANKER'
      ? 'bg-gradient-to-br from-red-600/95 to-red-800/95'
      : 'bg-gradient-to-br from-emerald-500/95 to-emerald-700/95';

  return (
    <div
      className={`absolute top-[28%] md:top-[21%] left-1/2 -translate-x-1/2 -translate-y-1/2 px-[18px] py-[7px] md:px-6 md:py-2.5 rounded-[14px] text-[1.05rem] md:text-[clamp(1.2rem,2.4vw,1.6rem)] font-black tracking-[0.08em] text-white text-center border-[1.5px] border-white/45 shadow-[0_12px_32px_rgba(0,0,0,0.65)] z-[8] [animation:dhsResultPop_500ms_cubic-bezier(0.22,1,0.36,1)_both] ${bgCls}`}
      role="status"
      aria-live="polite"
    >
      <div>{label}</div>
      <div className="text-[0.68rem] font-bold tracking-[0.12em] opacity-90 mt-0.5">
        ROYAL SPEED BACCARAT
      </div>
    </div>
  );
}
