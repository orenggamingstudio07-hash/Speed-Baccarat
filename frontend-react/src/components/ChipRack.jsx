import { memo } from 'react';

export const CHIPS = [
  { value: 20, label: '20', bg: '#e11d48' },
  { value: 50, label: '50', bg: '#0f766e' },
  { value: 100, label: '100', bg: '#1d4ed8' },
  { value: 500, label: '500', bg: '#dc2626' },
  { value: 1000, label: '1K', bg: '#ea580c' },
  { value: 5000, label: '5K', bg: '#16a34a' },
  { value: 10000, label: '10K', bg: '#18181b' },
  { value: 50000, label: '50K', bg: '#db2777' },
  { value: 100000, label: '100K', bg: '#d97706' },
];

export const ChipRack = memo(function ChipRack({ selectedChip, onSelectChip, disabled }) {
  return (
    <div className="flex flex-wrap justify-center gap-[5px]" role="radiogroup" aria-label="Select chip value">
      {CHIPS.map((c) => {
        const isSelected = selectedChip === c.value;
        return (
          <button
            key={c.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            disabled={disabled}
            onClick={() => onSelectChip(c.value)}
            className={`w-[38px] h-[38px] rounded-full border-[2.5px] border-dashed border-white/75 text-[0.65rem] font-black text-white cursor-pointer flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.5)] transition-transform duration-150 select-none [-webkit-tap-highlight-color:transparent] ${
              isSelected ? '-translate-y-1 scale-110 shadow-[0_0_0_3px_#fde047,0_8px_18px_rgba(0,0,0,0.6)]' : ''
            }`}
            style={{ backgroundColor: c.bg }}
          >
            {c.label}
          </button>
        );
      })}
    </div>
  );
});
