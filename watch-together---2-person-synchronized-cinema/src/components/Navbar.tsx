import React, { useState } from 'react';
import { Film, Copy, Check, Sun, Moon, LogOut } from 'lucide-react';
import { RoomState } from '../types';

interface NavbarProps {
  roomState: RoomState | null;
  participantCount: number;
  connectionStatus: 'connected' | 'syncing' | 'disconnected';
  ping: number;
  isCinemaLightsOn: boolean;
  onToggleCinemaLights: () => void;
  onLeaveRoom: () => void;
  onGoHome?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  roomState,
  participantCount,
  connectionStatus,
  ping,
  isCinemaLightsOn,
  onToggleCinemaLights,
  onLeaveRoom,
  onGoHome,
}) => {
  const [copied, setCopied] = useState(false);

  const maxCapacity = roomState?.maxCapacity || 2;
  const isFull = participantCount >= maxCapacity;

  const handleCopyLink = () => {
    if (!roomState) return;
    const url = `${window.location.origin}/?room=${roomState.roomId}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <header
      id="main-navbar"
      className={`sticky top-0 z-40 w-full transition-all duration-300 border-b backdrop-blur-xl ${
        isCinemaLightsOn
          ? 'bg-black/30 border-white/5 opacity-30 hover:opacity-100'
          : 'bg-black/40 border-white/10 shadow-2xl shadow-black/60'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div
          id="navbar-brand-logo"
          className="flex items-center gap-3 cursor-pointer select-none"
          onClick={() => {
            if (onGoHome) onGoHome();
            else if (!roomState) window.location.reload();
          }}
        >
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/25 shrink-0">
            <Film className="w-4 h-4 text-white" />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-lg sm:text-xl tracking-tight text-white">
              CINEMA<span className="text-indigo-400">SYNC</span>
            </span>
            <span className="hidden sm:inline-block text-[9px] uppercase tracking-widest font-semibold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
              WATCH PARTY
            </span>
          </div>
        </div>

        {/* Right Info & Actions */}
        {roomState ? (
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Dynamic Capacity Watching Counter Pill: 👥 X / Y Watching */}
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-colors ${
                isFull
                  ? 'bg-white/5 border-white/10 text-emerald-400'
                  : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-300'
              }`}
            >
              <div
                className={`w-2 h-2 rounded-full ${
                  isFull ? 'bg-emerald-400 animate-pulse' : 'bg-indigo-400 animate-ping'
                }`}
              />
              <span className="text-xs font-medium uppercase tracking-widest">
                👥 {participantCount} / {maxCapacity} Watching
              </span>
            </div>

            {/* Room ID Display */}
            <div className="hidden md:flex items-center text-xs font-mono text-white/40">
              ROOM ID:&nbsp;<span className="text-white/80 font-bold">{roomState.roomId}</span>
            </div>

            {/* Connection Ping Pill */}
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] font-mono text-white/60">
              {connectionStatus === 'connected' ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  <span>{ping > 0 ? `${ping}ms` : '32ms'}</span>
                </>
              ) : (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping"></span>
                  <span className="text-amber-400">Syncing</span>
                </>
              )}
            </div>

            {/* Copy Invite Link */}
            <button
              id="navbar-copy-invite-btn"
              onClick={handleCopyLink}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors flex items-center gap-2 border ${
                copied
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-white'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-white/70" />
                  <span className="hidden sm:inline">Copy Invite Link</span>
                  <span className="sm:hidden">Invite</span>
                </>
              )}
            </button>

            {/* Cinema Lights Button */}
            <button
              id="navbar-cinema-lights-btn"
              onClick={onToggleCinemaLights}
              title={isCinemaLightsOn ? 'Turn Cinema Lights ON' : 'Turn Cinema Lights OFF'}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10 transition-colors"
            >
              {isCinemaLightsOn ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-white/70" />}
            </button>

            {/* Leave Room Button */}
            <button
              id="navbar-leave-room-btn"
              onClick={onLeaveRoom}
              className="px-3 py-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Leave Room</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-full border border-white/10">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
              <span className="text-[11px] font-medium uppercase tracking-widest text-emerald-400">
                Sync Engine Active
              </span>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
