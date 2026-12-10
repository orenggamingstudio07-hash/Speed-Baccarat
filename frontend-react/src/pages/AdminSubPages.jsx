import { useEffect, useState } from 'react';
import { api } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { GameHeader } from '../components/GameHeader';
import { AdminNav } from './AdminDashboardPage';
import { formatCredits } from '../utils/baccarat';

export function AdminRoundsPage() {
  const [rounds, setRounds] = useState([]);
  useEffect(() => {
    api.adminRounds(0, 40).then((r) => setRounds(r?.content ?? []));
  }, []);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_50%_45%,#2b070e_0%,#09070a_85%)] text-[#f8f5f0]">
      <GameHeader />
      <main style={{ maxWidth: 1200, margin: '20px auto', padding: '0 16px' }}>
        <AdminNav />
        <div className="bg-gradient-to-br from-[#180e12]/95 to-[#0b080b]/95 border border-yellow-500/30 rounded-2xl shadow-[0_14px_36px_rgba(0,0,0,0.55)] p-5 overflow-x-auto">
          <h1 style={{ marginTop: 0, color: '#fde047', fontSize: '1.2rem' }}>Admin Round History</h1>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(234,179,8,0.3)', color: '#fde047' }}>
                <th style={{ padding: 8 }}>Round</th>
                <th style={{ padding: 8 }}>Player Score</th>
                <th style={{ padding: 8 }}>Banker Score</th>
                <th style={{ padding: 8 }}>Result</th>
              </tr>
            </thead>
            <tbody>
              {rounds.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <td style={{ padding: 8 }}>#{r.roundNumber}</td>
                  <td style={{ padding: 8 }}>{r.playerScore ?? '-'}</td>
                  <td style={{ padding: 8 }}>{r.bankerScore ?? '-'}</td>
                  <td style={{ padding: 8, fontWeight: 800 }}>{r.result ?? 'ACTIVE'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

export function AdminBetsPage() {
  const [bets, setBets] = useState([]);
  useEffect(() => {
    api.adminBets(0, 40).then((r) => setBets(r?.content ?? []));
  }, []);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_50%_45%,#2b070e_0%,#09070a_85%)] text-[#f8f5f0]">
      <GameHeader />
      <main style={{ maxWidth: 1200, margin: '20px auto', padding: '0 16px' }}>
        <AdminNav />
        <div className="bg-gradient-to-br from-[#180e12]/95 to-[#0b080b]/95 border border-yellow-500/30 rounded-2xl shadow-[0_14px_36px_rgba(0,0,0,0.55)] p-5 overflow-x-auto">
          <h1 style={{ marginTop: 0, color: '#fde047', fontSize: '1.2rem' }}>Admin Bets Ledger</h1>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(234,179,8,0.3)', color: '#fde047' }}>
                <th style={{ padding: 8 }}>Bet #</th>
                <th style={{ padding: 8 }}>Round</th>
                <th style={{ padding: 8 }}>Type</th>
                <th style={{ padding: 8 }}>Stake</th>
                <th style={{ padding: 8 }}>Return</th>
                <th style={{ padding: 8 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {bets.map((b) => (
                <tr key={b.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <td style={{ padding: 8 }}>{b.betNumber}</td>
                  <td style={{ padding: 8 }}>#{b.roundNumber}</td>
                  <td style={{ padding: 8 }}>{b.betType}</td>
                  <td style={{ padding: 8 }}>{formatCredits(b.stakeMinor)}</td>
                  <td style={{ padding: 8 }}>{formatCredits(b.totalReturnMinor)}</td>
                  <td style={{ padding: 8 }}>{b.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

export function AdminConfigPage() {
  const [cfg, setCfg] = useState(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.adminGetConfig().then(setCfg);
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const updated = await api.adminUpdateConfig({
        deckCount: Number(cfg.deckCount),
        bettingDurationSeconds: Number(cfg.bettingDurationSeconds),
        bettingClosedSeconds: Number(cfg.bettingClosedSeconds),
        dealingSeconds: Number(cfg.dealingSeconds),
        revealingSeconds: Number(cfg.revealingSeconds),
        settlingSeconds: Number(cfg.settlingSeconds),
        resultDisplaySeconds: Number(cfg.resultDisplaySeconds),
        minimumBetByType: cfg.minimumBetByType,
        maximumBetByType: cfg.maximumBetByType,
        maxTotalBetPerRound: Number(cfg.maxTotalBetPerRound),
        maxSideBetPerRound: Number(cfg.maxSideBetPerRound),
        requireMainBetForSideBet: Boolean(cfg.requireMainBetForSideBet),
        payoutMultipliers: cfg.payoutMultipliers,
        bonusPayoutTable: cfg.bonusPayoutTable,
      });
      setCfg(updated);
      setMsg('Configuration saved for future rounds and logged in audit history.');
    } catch (err) {
      setMsg(extractApiError(err));
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_50%_45%,#2b070e_0%,#09070a_85%)] text-[#f8f5f0]">
      <GameHeader />
      <main style={{ maxWidth: 860, margin: '20px auto', padding: '0 16px' }}>
        <AdminNav />
        <div className="bg-gradient-to-br from-[#180e12]/95 to-[#0b080b]/95 border border-yellow-500/30 rounded-2xl shadow-[0_14px_36px_rgba(0,0,0,0.55)] p-[22px]">
          <h1 style={{ marginTop: 0, color: '#fde047', fontSize: '1.2rem' }}>Game Configuration (Future Rounds Only)</h1>
          {msg && <div style={{ marginBottom: 12, padding: 10, borderRadius: 10, background: 'rgba(234,179,8,0.16)', color: '#fde047', fontSize: '0.84rem' }}>{msg}</div>}
          {!cfg ? (
            <p>Loading...</p>
          ) : (
            <form onSubmit={handleSave} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <label style={{ fontSize: '0.82rem' }}>
                Deck Count
                <input type="number" min={1} max={16} value={cfg.deckCount} onChange={(e) => setCfg({ ...cfg, deckCount: e.target.value })} style={{ width: '100%', padding: 8, marginTop: 4, borderRadius: 8, background: '#120d10', color: '#fff', border: '1px solid #444' }} />
              </label>
              <label style={{ fontSize: '0.82rem' }}>
                Betting Duration (sec)
                <input type="number" min={5} max={60} value={cfg.bettingDurationSeconds} onChange={(e) => setCfg({ ...cfg, bettingDurationSeconds: e.target.value })} style={{ width: '100%', padding: 8, marginTop: 4, borderRadius: 8, background: '#120d10', color: '#fff', border: '1px solid #444' }} />
              </label>
              <label style={{ fontSize: '0.82rem' }}>
                Max Total Bet / Round
                <input type="number" min={1} value={cfg.maxTotalBetPerRound} onChange={(e) => setCfg({ ...cfg, maxTotalBetPerRound: e.target.value })} style={{ width: '100%', padding: 8, marginTop: 4, borderRadius: 8, background: '#120d10', color: '#fff', border: '1px solid #444' }} />
              </label>
              <label style={{ fontSize: '0.82rem' }}>
                Max Side Bet / Round
                <input type="number" min={1} value={cfg.maxSideBetPerRound} onChange={(e) => setCfg({ ...cfg, maxSideBetPerRound: e.target.value })} style={{ width: '100%', padding: 8, marginTop: 4, borderRadius: 8, background: '#120d10', color: '#fff', border: '1px solid #444' }} />
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem' }}>
                <input type="checkbox" checked={cfg.requireMainBetForSideBet} onChange={(e) => setCfg({ ...cfg, requireMainBetForSideBet: e.target.checked })} />
                Require Main Bet Before Side Bet
              </label>
              <div style={{ gridColumn: '1 / -1' }}>
                <button type="submit" className="bg-gradient-to-br from-yellow-400 to-yellow-600 text-[#1a0709] border border-yellow-200 font-extrabold rounded-[10px] cursor-pointer hover:brightness-110 px-5 py-2.5">Save Configuration</button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

export function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  useEffect(() => {
    api.adminUsers(0, 50).then((r) => setUsers(r?.content ?? []));
  }, []);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_50%_45%,#2b070e_0%,#09070a_85%)] text-[#f8f5f0]">
      <GameHeader />
      <main style={{ maxWidth: 1200, margin: '20px auto', padding: '0 16px' }}>
        <AdminNav />
        <div className="bg-gradient-to-br from-[#180e12]/95 to-[#0b080b]/95 border border-yellow-500/30 rounded-2xl shadow-[0_14px_36px_rgba(0,0,0,0.55)] p-5 overflow-x-auto">
          <h1 style={{ marginTop: 0, color: '#fde047', fontSize: '1.2rem' }}>Admin Users</h1>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(234,179,8,0.3)', color: '#fde047' }}>
                <th style={{ padding: 8 }}>Username</th>
                <th style={{ padding: 8 }}>Email</th>
                <th style={{ padding: 8 }}>Role</th>
                <th style={{ padding: 8 }}>Demo Balance</th>
                <th style={{ padding: 8 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <td style={{ padding: 8 }}>{u.username}</td>
                  <td style={{ padding: 8 }}>{u.email}</td>
                  <td style={{ padding: 8 }}>{u.role}</td>
                  <td style={{ padding: 8 }}>{formatCredits(u.walletBalanceMinor)}</td>
                  <td style={{ padding: 8 }}>{u.active ? 'ACTIVE' : 'DISABLED'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
