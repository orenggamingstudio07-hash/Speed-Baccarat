import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { GameHeader } from '../components/GameHeader';
import { formatCredits } from '../utils/baccarat';

export function AdminNav() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
      <Link to="/admin" className="bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] cursor-pointer hover:bg-yellow-500/15 px-3.5 py-[7px] no-underline">Dashboard</Link>
      <Link to="/admin/rounds" className="bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] cursor-pointer hover:bg-yellow-500/15 px-3.5 py-[7px] no-underline">Rounds</Link>
      <Link to="/admin/bets" className="bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] cursor-pointer hover:bg-yellow-500/15 px-3.5 py-[7px] no-underline">Bets</Link>
      <Link to="/admin/users" className="bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] cursor-pointer hover:bg-yellow-500/15 px-3.5 py-[7px] no-underline">Users</Link>
      <Link to="/admin/config" className="bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] cursor-pointer hover:bg-yellow-500/15 px-3.5 py-[7px] no-underline">Config</Link>
      <Link to="/play/baccarat" className="bg-gradient-to-br from-yellow-400 to-yellow-600 text-[#1a0709] border border-yellow-200 font-extrabold rounded-[10px] cursor-pointer hover:brightness-110 px-3.5 py-[7px] no-underline">Live Table</Link>
    </div>
  );
}

export function AdminDashboardPage() {
  const [dash, setDash] = useState(null);
  const [users, setUsers] = useState([]);
  const [creditUserId, setCreditUserId] = useState('');
  const [creditAmount, setCreditAmount] = useState(10000);
  const [creditReason, setCreditReason] = useState('Demo testing grant');
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [d, u] = await Promise.all([api.adminDashboard(), api.adminUsers(0, 20)]);
    setDash(d);
    setUsers(u?.content ?? []);
  };

  useEffect(() => {
    load().catch((e) => setMsg(extractApiError(e)));
  }, []);

  const togglePause = async () => {
    try {
      if (dash?.gameEnabled) await api.adminPause();
      else await api.adminResume();
      await load();
      setMsg('Game status updated.');
    } catch (e) {
      setMsg(extractApiError(e));
    }
  };

  const handleGrantCredit = async (e) => {
    e.preventDefault();
    if (!creditUserId) return;
    try {
      await api.adminDemoCredit(creditUserId, { amountMinor: Number(creditAmount), reason: creditReason });
      setMsg('Demo credit granted and audited.');
      await load();
    } catch (err) {
      setMsg(extractApiError(err));
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_50%_45%,#2b070e_0%,#09070a_85%)] text-[#f8f5f0]">
      <GameHeader />
      <main style={{ maxWidth: 1200, margin: '20px auto', padding: '0 16px' }}>
        <AdminNav />
        {msg && <div style={{ marginBottom: 12, padding: 10, borderRadius: 10, background: 'rgba(234,179,8,0.16)', color: '#fde047', fontSize: '0.84rem' }}>{msg}</div>}

        {dash && (
          <div className="bg-gradient-to-br from-[#180e12]/95 to-[#0b080b]/95 border border-yellow-500/30 rounded-2xl shadow-[0_14px_36px_rgba(0,0,0,0.55)] p-5 mb-4">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
              <h1 style={{ margin: 0, color: '#fde047', fontSize: '1.25rem' }}>Admin Operations Dashboard</h1>
              <button type="button" onClick={togglePause} className="bg-gradient-to-br from-yellow-400 to-yellow-600 text-[#1a0709] border border-yellow-200 font-extrabold rounded-[10px] cursor-pointer hover:brightness-110 px-4 py-2">
                {dash.gameEnabled ? 'Pause Game' : 'Resume Game'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
              <div style={{ background: 'rgba(255,255,255,0.04)', padding: 12, borderRadius: 12 }}>
                <div style={{ fontSize: '0.75rem', color: '#b8a99a' }}>Players (Active)</div>
                <strong style={{ fontSize: '1.2rem' }}>{dash.totalPlayers} ({dash.activePlayers})</strong>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.04)', padding: 12, borderRadius: 12 }}>
                <div style={{ fontSize: '0.75rem', color: '#b8a99a' }}>Completed Rounds</div>
                <strong style={{ fontSize: '1.2rem' }}>{dash.totalRoundsCompleted}</strong>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.04)', padding: 12, borderRadius: 12 }}>
                <div style={{ fontSize: '0.75rem', color: '#b8a99a' }}>Total Staked</div>
                <strong style={{ fontSize: '1.2rem' }}>{formatCredits(dash.totalStakedMinor)}</strong>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.04)', padding: 12, borderRadius: 12 }}>
                <div style={{ fontSize: '0.75rem', color: '#b8a99a' }}>Observed RTP</div>
                <strong style={{ fontSize: '1.2rem', color: '#fde047' }}>{dash.observedRtpPercent}%</strong>
              </div>
            </div>
          </div>
        )}

        <div className="bg-gradient-to-br from-[#180e12]/95 to-[#0b080b]/95 border border-yellow-500/30 rounded-2xl shadow-[0_14px_36px_rgba(0,0,0,0.55)] p-5">
          <h2 style={{ marginTop: 0, color: '#fde047', fontSize: '1rem' }}>Grant Demo Credit (Audited)</h2>
          <form onSubmit={handleGrantCredit} style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <select
              value={creditUserId}
              onChange={(e) => setCreditUserId(e.target.value)}
              required
              style={{ padding: 10, borderRadius: 10, background: '#120d10', color: '#fff', border: '1px solid rgba(234,179,8,0.35)' }}
            >
              <option value="">Select Player...</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.username} ({formatCredits(u.walletBalanceMinor)})
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={creditAmount}
              onChange={(e) => setCreditAmount(e.target.value)}
              style={{ padding: 10, borderRadius: 10, background: '#120d10', color: '#fff', border: '1px solid rgba(234,179,8,0.35)' }}
            />
            <input
              type="text"
              required
              value={creditReason}
              onChange={(e) => setCreditReason(e.target.value)}
              placeholder="Reason"
              style={{ flex: 1, minWidth: 180, padding: 10, borderRadius: 10, background: '#120d10', color: '#fff', border: '1px solid rgba(234,179,8,0.35)' }}
            />
            <button type="submit" className="bg-gradient-to-br from-yellow-400 to-yellow-600 text-[#1a0709] border border-yellow-200 font-extrabold rounded-[10px] cursor-pointer hover:brightness-110 px-4 py-2.5">Grant Demo Credits</button>
          </form>
        </div>
      </main>
    </div>
  );
}
