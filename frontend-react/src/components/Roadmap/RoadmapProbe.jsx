function ProbeIcons({ probe }) {
  const eyeColor = probe?.bigEyeBoy === 'RED' ? 'border-red-500' : probe?.bigEyeBoy === 'BLUE' ? 'border-blue-400' : 'border-white/30';
  const smallColor = probe?.smallRoad === 'RED' ? 'bg-red-500' : probe?.smallRoad === 'BLUE' ? 'bg-blue-400' : 'bg-white/25';
  const cockStroke = probe?.cockroachRoad === 'RED' ? '#ef4444' : probe?.cockroachRoad === 'BLUE' ? '#60a5fa' : 'rgba(255,255,255,0.3)';

  return (
    <span className="inline-flex items-center gap-1 ml-1">
      <span className={`w-[9px] h-[9px] rounded-full border-[1.8px] ${eyeColor}`} />
      <span className={`w-[8px] h-[8px] rounded-full ${smallColor}`} />
      <svg viewBox="0 0 12 12" className="w-[9px] h-[9px]">
        <line x1="2" y1="10" x2="10" y2="2" stroke={cockStroke} strokeWidth="2" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function RoadmapProbe({ askPlayer, askBanker, activeProbe, onToggleProbe }) {
  return (
    <div className="inline-flex items-center gap-1.5 shrink-0" aria-label="Road Preview">
      <button
        type="button"
        onClick={() => onToggleProbe?.(activeProbe === 'PLAYER' ? null : 'PLAYER')}
        title="Road Preview: Ask Player"
        aria-label="Ask Player Road Preview"
        className={`inline-flex items-center px-2 py-[2px] rounded-full text-[0.62rem] font-black text-white bg-blue-700/85 border cursor-pointer transition-all ${
          activeProbe === 'PLAYER' ? 'border-yellow-300 ring-1 ring-yellow-300' : 'border-blue-400/60 hover:border-blue-300'
        }`}
      >
        <span>P</span>
        <ProbeIcons probe={askPlayer} />
      </button>

      <button
        type="button"
        onClick={() => onToggleProbe?.(activeProbe === 'BANKER' ? null : 'BANKER')}
        title="Road Preview: Ask Banker"
        aria-label="Ask Banker Road Preview"
        className={`inline-flex items-center px-2 py-[2px] rounded-full text-[0.62rem] font-black text-white bg-red-700/85 border cursor-pointer transition-all ${
          activeProbe === 'BANKER' ? 'border-yellow-300 ring-1 ring-yellow-300' : 'border-red-400/60 hover:border-red-300'
        }`}
      >
        <span>B</span>
        <ProbeIcons probe={askBanker} />
      </button>
    </div>
  );
}
