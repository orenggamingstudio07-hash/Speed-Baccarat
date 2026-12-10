import { Link } from 'react-router-dom';
import { GameHeader } from '../components/GameHeader';

export function RulesPage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_50%_45%,#2b070e_0%,#09070a_85%)] text-[#f8f5f0]">
      <GameHeader />
      <main style={{ maxWidth: 860, margin: '24px auto', padding: '0 16px' }}>
        <div className="bg-gradient-to-br from-[#180e12]/95 to-[#0b080b]/95 border border-yellow-500/30 rounded-2xl shadow-[0_14px_36px_rgba(0,0,0,0.55)] p-[26px] leading-[1.65]">
          <h1 style={{ marginTop: 0, color: '#fde047' }}>Crown Speed Baccarat — Official Rules</h1>
          <p><strong>Demo Credits Notice:</strong> All balances and payouts use demo credits only. No real-money transactions exist.</p>

          <h2 style={{ color: '#fde047', fontSize: '1.05rem' }}>Card Values</h2>
          <ul>
            <li>Ace = 1 point</li>
            <li>2 through 9 = face value</li>
            <li>10, Jack, Queen, King = 0 points</li>
            <li>Hand score is the sum modulo 10 (e.g. 7 + 8 = 15 → 5).</li>
          </ul>

          <h2 style={{ color: '#fde047', fontSize: '1.05rem' }}>Drawing Rules</h2>
          <ul>
            <li><strong>Natural 8 or 9:</strong> Neither hand draws a third card.</li>
            <li><strong>Player:</strong> Draws on 0–5, stands on 6–7.</li>
            <li><strong>Banker:</strong> Draws on 0–5 when Player stands; otherwise follows the standard tableau based on Player&apos;s third card.</li>
          </ul>

          <h2 style={{ color: '#fde047', fontSize: '1.05rem' }}>Payout Table</h2>
          <ul>
            <li>Player: 1:1 (Tie = Push)</li>
            <li>Banker: 0.95:1 (Tie = Push)</li>
            <li>Tie: 8:1</li>
            <li>Player Pair / Banker Pair: 11:1</li>
            <li>Perfect Pair: 25:1 • Either Pair: 5:1</li>
            <li>Player / Banker Bonus: Natural Win 1:1, Natural Tie Push, Non-natural margin 4–9 pays 1:1 up to 30:1.</li>
          </ul>

          <Link to="/play/baccarat" className="bg-gradient-to-br from-yellow-400 to-yellow-600 text-[#1a0709] border border-yellow-200 font-extrabold rounded-[10px] cursor-pointer hover:brightness-110 inline-block px-[18px] py-2.5 no-underline mt-2.5">
            Back to Table
          </Link>
        </div>
      </main>
    </div>
  );
}
