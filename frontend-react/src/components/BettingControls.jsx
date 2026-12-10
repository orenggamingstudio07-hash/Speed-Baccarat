import { Undo2, Trash2, RotateCcw } from 'lucide-react';
import { formatCredits } from '../utils/baccarat';

export function BettingControls({
  totalBetMinor,
  balanceMinor,
  disabled,
  hasBets,
  onUndo,
  onClear,
  onRebet,
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        marginTop: 14,
        paddingTop: 12,
        borderTop: '1px solid rgba(234,179,8,0.2)',
      }}
    >
      <div style={{ display: 'flex', gap: 16, fontSize: '0.85rem' }}>
        <div>
          <span style={{ color: '#b8a99a' }}>Total Bet: </span>
          <strong style={{ color: '#fde047' }}>{formatCredits(totalBetMinor)}</strong>
        </div>
        <div>
          <span style={{ color: '#b8a99a' }}>Balance: </span>
          <strong style={{ color: '#34d399' }}>{formatCredits(balanceMinor)}</strong>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          disabled={disabled || !hasBets}
          onClick={onUndo}
          className="bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] cursor-pointer hover:bg-yellow-500/15 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-2 inline-flex items-center gap-1.5 text-[0.8rem]"
        >
          <Undo2 size={14} /> Undo
        </button>
        <button
          type="button"
          disabled={disabled || !hasBets}
          onClick={onClear}
          className="bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] cursor-pointer hover:bg-yellow-500/15 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-2 inline-flex items-center gap-1.5 text-[0.8rem]"
        >
          <Trash2 size={14} /> Clear
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={onRebet}
          className="bg-gradient-to-br from-yellow-400 to-yellow-600 text-[#1a0709] border border-yellow-200 font-extrabold rounded-[10px] cursor-pointer hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed px-3.5 py-2 inline-flex items-center gap-1.5 text-[0.8rem]"
        >
          <RotateCcw size={14} /> Rebet
        </button>
      </div>
    </div>
  );
}
