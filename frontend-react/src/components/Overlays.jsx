import { X } from 'lucide-react';
import { formatCredits } from '../utils/baccarat';

export function PayoutRulesModal({ open, onClose }) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(0,0,0,0.75)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={onClose}
    >
      <div className="bg-gradient-to-br from-[#180e12]/95 to-[#0b080b]/95 border border-yellow-500/30 rounded-2xl shadow-[0_14px_36px_rgba(0,0,0,0.55)] max-w-[540px] w-full p-[22px]" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 style={{ margin: 0, color: '#fde047', fontSize: '1.1rem' }}>Crown Speed Baccarat — Rules &amp; Payouts</h2>
          <button type="button" onClick={onClose} className="bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] cursor-pointer hover:bg-yellow-500/15 p-1.5" aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <div style={{ fontSize: '0.84rem', lineHeight: 1.55, color: '#e5e7eb' }}>
          <p><strong>Demo Credits Only:</strong> No real-money wagering, deposits, or withdrawals.</p>
          <ul>
            <li><strong>Player:</strong> 1:1 (Tie = Push)</li>
            <li><strong>Banker:</strong> 0.95:1 (Tie = Push)</li>
            <li><strong>Tie:</strong> 8:1</li>
            <li><strong>Player Pair / Banker Pair:</strong> 11:1</li>
            <li><strong>Perfect Pair:</strong> 25:1 • <strong>Either Pair:</strong> 5:1</li>
            <li><strong>Player / Banker Bonus:</strong> Natural Win 1:1, Natural Tie Push, Non-natural margin 4–9 pays 1:1 up to 30:1.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export function MyBetsDrawer({ open, bets = [], onClose }) {
  if (!open) return null;
  return (
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(0,0,0,0.65)', display: 'flex', justifyContent: 'flex-end' }}
      onClick={onClose}
    >
      <div
        className="bg-gradient-to-br from-[#180e12]/95 to-[#0b080b]/95 border border-yellow-500/30 shadow-[0_14px_36px_rgba(0,0,0,0.55)] w-full max-w-[380px] h-full rounded-none p-5 overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ margin: 0, color: '#fde047' }}>Current Round Bets</h3>
          <button type="button" onClick={onClose} className="bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] cursor-pointer hover:bg-yellow-500/15 p-1.5">
            <X size={16} />
          </button>
        </div>
        {bets.length === 0 ? (
          <p style={{ color: '#b8a99a', fontSize: '0.85rem' }}>No bets placed in this round yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {bets.map((b) => (
              <div key={b.id} style={{ padding: 10, borderRadius: 10, background: 'rgba(255,255,255,0.05)', fontSize: '0.82rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
                  <span>{b.betType}</span>
                  <span style={{ color: '#fde047' }}>{formatCredits(b.stakeMinor)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#b8a99a', marginTop: 4 }}>
                  <span>{b.betNumber}</span>
                  <span>{b.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;
  return (
    <div style={{ position: 'fixed', bottom: 16, right: 16, zIndex: 70, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {toasts.map((t) => (
        <div
          key={t.id}
          role="alert"
          onClick={() => onDismiss(t.id)}
          style={{
            padding: '10px 14px',
            borderRadius: 10,
            background: t.type === 'error' ? '#7f1d1d' : '#065f46',
            border: '1px solid rgba(253,224,71,0.45)',
            color: '#fff',
            fontSize: '0.82rem',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 8px 20px rgba(0,0,0,0.45)',
          }}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
