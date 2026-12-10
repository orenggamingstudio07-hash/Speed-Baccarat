import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  BookOpen,
  Maximize2,
  History,
  Shield,
  Users,
  Coins,
  LogOut,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { formatCredits } from '../utils/baccarat';

export function GameHeader({ onOpenRules }) {
  const { user, soundEnabled, toggleSound, wsConnected, gameState, clearAuth } = useGameStore();
  const navigate = useNavigate();

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleLogout = () => {
    clearAuth();
    navigate('/play/baccarat');
  };

  return (
    <header className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 bg-[#080608]/95 border-b border-yellow-500/35 sticky top-0 z-40">
      <div className="flex items-center gap-2 flex-wrap">
        <button type="button" onClick={() => navigate('/history')} className="bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] cursor-pointer hover:bg-yellow-500/15 px-2.5 py-1.5" aria-label="Lobby / History">
          <ArrowLeft size={16} />
        </button>
        <Link to="/play/baccarat" className="text-[1.05rem] font-black tracking-[0.08em] text-[#fde047] uppercase no-underline">
          Royal Speed Baccarat
        </Link>
        <span
          className="bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] px-2.5 py-1 text-[0.75rem] inline-flex items-center gap-1.5"
          title="Online players"
        >
          <Users size={14} /> {gameState?.onlinePlayers ?? 1}
        </span>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            fontSize: '0.72rem',
            color: wsConnected ? '#34d399' : '#f87171',
          }}
          title={wsConnected ? 'Live WebSocket Connected' : 'Reconnecting...'}
        >
          {wsConnected ? <Wifi size={14} /> : <WifiOff size={14} />}
          {wsConnected ? 'LIVE' : 'OFFLINE'}
        </span>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {user && (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-br from-[#1b1216] to-[#0d090b] border border-yellow-500/55 font-extrabold text-[#fde047] tabular-nums" aria-label="Demo Credit Balance">
            <Coins size={16} />
            <span>{formatCredits(user.walletBalanceMinor)}</span>
            <span className="text-[0.68rem] opacity-80">DEMO</span>
          </div>
        )}

        <button type="button" onClick={toggleSound} className="bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] cursor-pointer hover:bg-yellow-500/15 px-2.5 py-1.5" aria-label="Toggle Sound">
          {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>

        <button type="button" onClick={onOpenRules || (() => navigate('/rules'))} className="bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] cursor-pointer hover:bg-yellow-500/15 px-2.5 py-1.5 inline-flex items-center gap-1 text-[0.78rem]">
          <BookOpen size={15} /> Rules
        </button>

        <button type="button" onClick={toggleFullscreen} className="bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] cursor-pointer hover:bg-yellow-500/15 px-2.5 py-1.5" aria-label="Fullscreen">
          <Maximize2 size={16} />
        </button>

        <Link to="/history" className="bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] cursor-pointer hover:bg-yellow-500/15 px-2.5 py-1.5 no-underline inline-flex items-center gap-1 text-[0.78rem]">
          <History size={15} /> Lobby
        </Link>

        {user?.role === 'ADMIN' && (
          <Link to="/admin" className="bg-gradient-to-br from-yellow-400 to-yellow-600 text-[#1a0709] border border-yellow-200 font-extrabold rounded-[10px] cursor-pointer hover:brightness-110 px-2.5 py-1.5 no-underline inline-flex items-center gap-1 text-[0.78rem]">
            <Shield size={15} /> Admin
          </Link>
        )}

        {user && (
          <button type="button" onClick={handleLogout} className="bg-white/5 text-[#f8f5f0] border border-yellow-500/30 rounded-[10px] cursor-pointer hover:bg-yellow-500/15 px-2.5 py-1.5" aria-label="Logout">
            <LogOut size={15} />
          </button>
        )}
      </div>
    </header>
  );
}
