import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/endpoints';
import { useGameStore } from '../store/useGameStore';
import { GameHeader } from '../components/GameHeader';
import { formatCredits } from '../utils/baccarat';

export function HistoryPage() {
  const accessToken = useGameStore((s) => s.accessToken);
  const [tab, setTab] = useState(accessToken ? 'bets' : 'rounds');
  const [bets, setBets] = useState([]);
  const [rounds, setRounds] = useState([]);
  const [txs, setTxs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      accessToken ? api.getMyBets({ page: 0, size: 30 }) : Promise.resolve(null),
      api.getRoundHistory(0, 30),
      accessToken ? api.getTransactions(0, 30) : Promise.resolve(null),
    ])
      .then(([b, r, t]) => {
        setBets(b?.content ?? []);
        setRounds(r?.content ?? []);
        setTxs(t?.content ?? []);
      })
      .finally(() => setLoading(false));
  }, [accessToken]);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_50%_45%,#2b070e_0%,#09070a_85%)] text-[#f8f5f0]">
      <GameHeader />
      <main style={{ maxWidth: 1060, margin: '20px auto', padding: '0 16px' }}>
        <div className="bg-gradient-to-br from-[#180e12]/95 to-[#0b080b]/95 border border-yellow-500/30 rounded-2xl shadow-[0_14px_36px_rgba(0,0,0,0.55)] p-5">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
            <h1 style={{ margin: 0, color: '#fde047', fontSize: '1.25rem' }}>Player Lobby &amp; History</h1>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={() => setTab('bets')} className={tab === 'bets' ? 'bg-gradient-to-br from-yellow-400 to-yellow-600 text-[#1a0709] border border-yellow-200 font-extrabold rounded-[10px] cursor-pointer hover:brightness-110 px-3.5 py-[7px]' : 'bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] cursor-pointer hover:bg-yellow-500/15 px-3.5 py-[7px]'}>My Bets</button>
              <button type="button" onClick={() => setTab('rounds')} className={tab === 'rounds' ? 'bg-gradient-to-br from-yellow-400 to-yellow-600 text-[#1a0709] border border-yellow-200 font-extrabold rounded-[10px] cursor-pointer hover:brightness-110 px-3.5 py-[7px]' : 'bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] cursor-pointer hover:bg-yellow-500/15 px-3.5 py-[7px]'}>Rounds</button>
              <button type="button" onClick={() => setTab('wallet')} className={tab === 'wallet' ? 'bg-gradient-to-br from-yellow-400 to-yellow-600 text-[#1a0709] border border-yellow-200 font-extrabold rounded-[10px] cursor-pointer hover:brightness-110 px-3.5 py-[7px]' : 'bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] cursor-pointer hover:bg-yellow-500/15 px-3.5 py-[7px]'}>Wallet</button>
              <Link to="/play/baccarat" className="bg-gradient-to-br from-yellow-400 to-yellow-600 text-[#1a0709] border border-yellow-200 font-extrabold rounded-[10px] cursor-pointer hover:brightness-110 px-3.5 py-[7px] no-underline">Play Table</Link>
            </div>
          </div>

          {loading ? (
            <p style={{ color: '#b8a99a' }}>Loading history...</p>
          ) : tab === 'bets' ? (
            <div style={{ overflowX: 'auto' }}>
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
          ) : tab === 'rounds' ? (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(234,179,8,0.3)', color: '#fde047' }}>
                    <th style={{ padding: 8 }}>Round</th>
                    <th style={{ padding: 8 }}>Player</th>
                    <th style={{ padding: 8 }}>Banker</th>
                    <th style={{ padding: 8 }}>Outcome</th>
                  </tr>
                </thead>
                <tbody>
                  {rounds.map((r) => (
                    <tr key={r.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                      <td style={{ padding: 8 }}>#{r.roundNumber}</td>
                      <td style={{ padding: 8 }}>{r.playerScore}</td>
                      <td style={{ padding: 8 }}>{r.bankerScore}</td>
                      <td style={{ padding: 8, fontWeight: 800 }}>{r.result}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(234,179,8,0.3)', color: '#fde047' }}>
                    <th style={{ padding: 8 }}>Type</th>
                    <th style={{ padding: 8 }}>Amount</th>
                    <th style={{ padding: 8 }}>After</th>
                    <th style={{ padding: 8 }}>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {txs.map((t) => (
                    <tr key={t.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                      <td style={{ padding: 8 }}>{t.transactionType}</td>
                      <td style={{ padding: 8 }}>{formatCredits(t.amountMinor)}</td>
                      <td style={{ padding: 8 }}>{formatCredits(t.balanceAfterMinor)}</td>
                      <td style={{ padding: 8 }}>{t.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
