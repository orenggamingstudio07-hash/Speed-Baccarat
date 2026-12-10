import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { useGameStore } from '../store/useGameStore';

export function RegisterPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const setAuth = useGameStore((s) => s.setAuth);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.register({ username, email, password, displayName });
      setAuth(res.accessToken, res.refreshToken, res.user);
      navigate('/play/baccarat');
    } catch (err) {
      setError(extractApiError(err, 'Registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_50%_45%,#2b070e_0%,#09070a_85%)] text-[#f8f5f0] flex items-center justify-center p-4">
      <div className="bg-gradient-to-br from-[#180e12]/95 to-[#0b080b]/95 border border-yellow-500/30 rounded-2xl shadow-[0_14px_36px_rgba(0,0,0,0.55)] max-w-[420px] w-full p-7">
        <h1 style={{ margin: '0 0 6px', color: '#fde047', fontSize: '1.4rem', textAlign: 'center' }}>
          JOIN CROWN SPEED BACCARAT
        </h1>
        <p style={{ margin: '0 0 18px', textAlign: 'center', fontSize: '0.82rem', color: '#b8a99a' }}>
          Receive demo credits to play at the live table
        </p>

        {error && (
          <div role="alert" style={{ background: '#7f1d1d', padding: '10px 12px', borderRadius: 10, fontSize: '0.82rem', marginBottom: 14 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            type="text"
            required
            minLength={3}
            placeholder="Username (letters, numbers, _)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={{ padding: 12, borderRadius: 10, border: '1px solid rgba(234,179,8,0.35)', background: 'rgba(0,0,0,0.45)', color: '#fff' }}
          />
          <input
            type="text"
            placeholder="Display Name (optional)"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            style={{ padding: 12, borderRadius: 10, border: '1px solid rgba(234,179,8,0.35)', background: 'rgba(0,0,0,0.45)', color: '#fff' }}
          />
          <input
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ padding: 12, borderRadius: 10, border: '1px solid rgba(234,179,8,0.35)', background: 'rgba(0,0,0,0.45)', color: '#fff' }}
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Password (8+ characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ padding: 12, borderRadius: 10, border: '1px solid rgba(234,179,8,0.35)', background: 'rgba(0,0,0,0.45)', color: '#fff' }}
          />
          <button type="submit" disabled={loading} className="bg-gradient-to-br from-yellow-400 to-yellow-600 text-[#1a0709] border border-yellow-200 font-extrabold rounded-[10px] cursor-pointer hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed p-3 text-[0.92rem]">
            {loading ? 'Creating Account...' : 'Register & Play'}
          </button>
        </form>

        <p style={{ marginTop: 16, textAlign: 'center', fontSize: '0.82rem', color: '#b8a99a' }}>
          Already registered? <Link to="/login" style={{ color: '#fde047', fontWeight: 700 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
