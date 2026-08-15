import React, { useState } from 'react';
import { Users, Copy, Check, RefreshCw, Film, Crown, UserCheck, ShieldAlert } from 'lucide-react';
import { Participant } from '../types';

interface RoomParticipantsProps {
  roomId: string;
  participants: Participant[];
  currentUserId: string;
  ping: number;
  maxCapacity?: number;
  onOpenChangeVideo: () => void;
  onForceResync: () => void;
}

export const RoomParticipants: React.FC<RoomParticipantsProps> = ({
  roomId,
  participants,
  currentUserId,
  ping,
  maxCapacity = 2,
  onOpenChangeVideo,
  onForceResync,
}) => {
  const [copied, setCopied] = useState(false);
  const [isResyncing, setIsResyncing] = useState(false);

  const activeParticipants = participants.filter((p) => p.online);
  const activeCount = activeParticipants.length;
  const isFull = activeCount >= maxCapacity;

  const handleCopy = () => {
    const url = `${window.location.origin}/?room=${roomId}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleResyncClick = () => {
    setIsResyncing(true);
    onForceResync();
    setTimeout(() => setIsResyncing(false), 800);
  };

  // Color badges for different watcher indices
  const userColors = [
    'bg-indigo-600/80 border-indigo-400/40 text-indigo-200',
    'bg-purple-600/80 border-purple-400/40 text-purple-200',
    'bg-emerald-600/80 border-emerald-400/40 text-emerald-200',
    'bg-rose-600/80 border-rose-400/40 text-rose-200',
    'bg-amber-600/80 border-amber-400/40 text-amber-200',
  ];

  return (
    <div id="room-participants-card" className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-5 space-y-4 shadow-2xl">
      {/* Header with dynamic 2/3/4/5 capacity indicator */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center space-x-2">
          <Users className="w-4 h-4 text-indigo-400" />
          <h3 className="text-xs font-bold text-white uppercase tracking-widest">
            Participants ({maxCapacity} Max)
          </h3>
        </div>
        <span
          className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${
            isFull
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-300'
          }`}
        >
          {activeCount} / {maxCapacity} Watching {isFull ? '• Full' : ''}
        </span>
      </div>

      {/* Participants List */}
      <div className="space-y-2.5">
        {participants.map((p, idx) => {
          const isMe = p.id === currentUserId;
          const colorClass = userColors[idx % userColors.length];

          return (
            <div
              key={p.id}
              className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                isMe
                  ? 'bg-white/10 border-indigo-500/40 shadow-md'
                  : 'bg-white/5 border-white/10'
              }`}
            >
              <div className="flex items-center space-x-3 min-w-0">
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center text-xl shadow-lg shrink-0 ${colorClass}`}>
                  {p.avatar || '🎬'}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center space-x-1.5 truncate">
                    <span className="text-sm font-medium text-white truncate">
                      {p.name}
                    </span>
                    {p.isHost && (
                      <span className="inline-flex items-center gap-0.5 text-[9px] uppercase font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        <Crown className="w-2.5 h-2.5" />
                        Host
                      </span>
                    )}
                    {isMe && (
                      <span className="text-[9px] uppercase font-semibold px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        You
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-xs flex items-center gap-1.5 mt-0.5 ${
                      p.online ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        p.online ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                      }`}
                    ></span>
                    <span>
                      {p.online
                        ? isMe && ping > 0
                          ? `In Sync • Connected (${ping}ms)`
                          : 'In Sync • Watching'
                        : 'Offline / Away'}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          );
        })}

        {/* Empty slots indicator if room not full */}
        {activeCount < maxCapacity && (
          <div className="p-3.5 rounded-2xl border border-dashed border-indigo-500/30 bg-indigo-500/5 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-indigo-300">
              <div className="flex items-center space-x-1.5">
                <div className="w-2 h-2 rounded-full bg-indigo-400 animate-ping"></div>
                <span className="font-medium">
                  {maxCapacity - activeCount} slot{maxCapacity - activeCount > 1 ? 's' : ''} available
                </span>
              </div>
              <span className="text-[11px] font-mono text-white/40">ROOM: {roomId}</span>
            </div>

            <button
              id="invite-participants-card-btn"
              type="button"
              onClick={handleCopy}
              className={`w-full py-2 px-3 rounded-xl text-xs font-medium flex items-center justify-center space-x-1.5 transition border shadow-md ${
                copied
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white border-transparent shadow-indigo-500/25'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Invite Link Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Invite Link ({roomId})</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Quick Actions Bar */}
      <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-2">
        <button
          id="resync-button"
          type="button"
          onClick={handleResyncClick}
          disabled={isResyncing}
          className="flex items-center justify-center space-x-1.5 py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-white/80 hover:text-white text-xs font-medium border border-white/10 transition cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isResyncing ? 'animate-spin text-indigo-400' : ''}`} />
          <span>{isResyncing ? 'Syncing...' : 'Force Re-Sync'}</span>
        </button>

        <button
          id="change-video-button"
          type="button"
          onClick={onOpenChangeVideo}
          className="flex items-center justify-center space-x-1.5 py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-white/80 hover:text-white text-xs font-medium border border-white/10 transition cursor-pointer"
        >
          <Film className="w-3.5 h-3.5 text-indigo-400" />
          <span>Change Video</span>
        </button>
      </div>
    </div>
  );
};
