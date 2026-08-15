import React, { useState } from 'react';
import {
  Link2,
  KeyRound,
  ArrowLeft,
  RefreshCw,
  AlertCircle,
  Lock,
  Users,
  Film,
  CheckCircle2,
  Play,
} from 'lucide-react';
import { AVATAR_OPTIONS } from '../utils/helpers';
import { fetchRoomDetails } from '../services/api';
import { RoomState, ChatMessage } from '../types';

interface JoinRoomScreenProps {
  onJoinSuccess: (room: RoomState, initialMessages: ChatMessage[], userId: string, participantCount: number) => void;
  onBackToHome: () => void;
  defaultInput?: string;
}

export const JoinRoomScreen: React.FC<JoinRoomScreenProps> = ({
  onJoinSuccess,
  onBackToHome,
  defaultInput = '',
}) => {
  // Input fields (user can use room code or paste full invite URL)
  const [inputValue, setInputValue] = useState(defaultInput);
  const [userName, setUserName] = useState('Guest Watcher');
  const [userAvatar, setUserAvatar] = useState('🍿');
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  // Joining state stages: 'idle' | 'finding' | 'checking_status' | 'checking_capacity' | 'joining' | 'loading_video' | 'success'
  const [processStage, setProcessStage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isFullError, setIsFullError] = useState<{ roomId: string; count: number; max: number } | null>(null);

  // Extract room ID from either "ABX729" or "https://.../?room=ABX729"
  const extractRoomId = (raw: string): string => {
    const trimmed = raw.trim();
    if (!trimmed) return '';

    // Check if it's a URL
    try {
      if (trimmed.includes('?room=') || trimmed.includes('&room=')) {
        const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
        const roomParam = url.searchParams.get('room');
        if (roomParam) return roomParam.toUpperCase().trim();
      }
    } catch {
      // ignore
    }

    // Direct room code (alphanumeric, e.g. ABX729)
    const codeMatch = trimmed.match(/[a-zA-Z0-9]{4,10}/);
    return codeMatch ? codeMatch[0].toUpperCase() : trimmed.toUpperCase();
  };

  const handleStartJoin = async () => {
    const roomId = extractRoomId(inputValue);
    if (!roomId || roomId.length < 3) {
      setErrorMessage('Please enter a valid 6-character room code or paste an invite link.');
      return;
    }

    setErrorMessage(null);
    setIsFullError(null);

    try {
      // 1. FIND ROOM
      setProcessStage('FINDING ROOM');
      await new Promise((r) => setTimeout(r, 300));

      // 2. CHECK ROOM STATUS
      setProcessStage('CHECKING ROOM STATUS');
      const details = await fetchRoomDetails(roomId);

      // 3. CHECK CAPACITY
      setProcessStage('CHECKING CAPACITY');
      await new Promise((r) => setTimeout(r, 300));

      const maxCap = details.room.maxCapacity || 2;
      const currentCount = details.participantCount || (details.room.participants ? details.room.participants.filter(p => p.online).length : 1);

      if (details.isFull || currentCount >= maxCap) {
        setIsFullError({
          roomId,
          count: currentCount,
          max: maxCap,
        });
        setProcessStage(null);
        return;
      }

      // 4. JOIN ROOM
      setProcessStage('JOINING ROOM');
      await new Promise((r) => setTimeout(r, 250));

      // 5. LOAD VIDEO & SYNC
      setProcessStage('LOADING VIDEO & SYNCING');
      await new Promise((r) => setTimeout(r, 350));

      const generatedUserId = 'user_' + Math.random().toString(36).substring(2, 9);
      onJoinSuccess(
        details.room,
        details.messages || [],
        generatedUserId,
        currentCount + 1
      );
    } catch (err: any) {
      setErrorMessage(err.message || `Could not find room "${roomId}". Please check your code.`);
      setProcessStage(null);
    }
  };

  return (
    <div id="join-room-screen" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToHome}
          className="flex items-center gap-2 text-white/60 hover:text-white text-xs sm:text-sm font-medium px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <div className="flex items-center gap-2 text-xs font-mono text-purple-400 bg-purple-500/10 px-3 py-1 rounded-full border border-purple-500/20">
          <Link2 className="w-3.5 h-3.5" />
          <span>JOIN ROOM PORTAL</span>
        </div>
      </div>

      {/* Main Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl sm:text-5xl font-light text-white tracking-tight">
          Join an Existing{' '}
          <span className="font-bold bg-gradient-to-r from-purple-400 to-indigo-300 bg-clip-text text-transparent">
            Watch Room
          </span>
        </h1>
        <p className="text-white/50 text-xs sm:text-sm max-w-lg mx-auto font-light leading-relaxed">
          Enter the 6-character room code or paste the invite link shared by the host. The movie and playback position load automatically!
        </p>
      </div>

      {/* Main Input Card */}
      <div className="bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl space-y-6">
        {/* Dual Mode Entry: Room Code or Full Invite Link */}
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-widest text-white/50">
              Enter Room Code or Paste Invite Link
            </label>
            <div className="relative flex items-center">
              <div className="absolute left-4 text-white/40 pointer-events-none">
                <KeyRound className="w-5 h-5" />
              </div>
              <input
                id="join-room-input"
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !processStage) handleStartJoin();
                }}
                placeholder="e.g. ABX729  or  https://.../?room=ABX729"
                className="w-full pl-12 pr-4 py-4 bg-white/5 border border-white/10 focus:border-purple-500 rounded-xl text-white placeholder-white/30 text-sm sm:text-base font-mono uppercase tracking-wider outline-none transition-colors"
              />
            </div>
            <p className="text-xs text-white/40">
              Paste the full room link or just the 6-digit code. We detect it automatically.
            </p>
          </div>

          {/* User Profile for Joiner */}
          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-3 w-full sm:w-auto">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowAvatarPicker(!showAvatarPicker)}
                  className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-xl transition"
                  title="Choose your avatar"
                >
                  {userAvatar}
                </button>
                {showAvatarPicker && (
                  <div className="absolute bottom-12 left-0 z-50 p-2 bg-[#0d0d14] border border-white/10 rounded-2xl shadow-2xl grid grid-cols-4 gap-1.5 w-48 backdrop-blur-2xl">
                    {AVATAR_OPTIONS.map((av) => (
                      <button
                        key={av}
                        type="button"
                        onClick={() => {
                          setUserAvatar(av);
                          setShowAvatarPicker(false);
                        }}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-xl transition"
                      >
                        {av}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex-1 sm:w-48">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-white/40">
                  Your Display Name
                </label>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  maxLength={20}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white font-medium focus:border-purple-500 outline-none"
                />
              </div>
            </div>

            {/* Action Button */}
            <button
              id="join-room-submit-btn"
              type="button"
              disabled={!!processStage || !inputValue.trim()}
              onClick={handleStartJoin}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm sm:text-base shadow-xl shadow-purple-500/25 hover:scale-[1.02] active:scale-[0.99] transition disabled:opacity-50 cursor-pointer"
            >
              {processStage ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>{processStage}...</span>
                </>
              ) : (
                <>
                  <Link2 className="w-5 h-5" />
                  <span>🔗 JOIN ROOM</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Dynamic Joining Process Visualizer */}
        {processStage && (
          <div className="p-4 rounded-2xl bg-purple-950/30 border border-purple-500/30 space-y-3 animate-in fade-in">
            <div className="flex items-center justify-between text-xs font-mono text-purple-300">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span className="font-bold">Joining Pipeline Active</span>
              </div>
              <span className="text-[11px] text-white/50">{processStage}</span>
            </div>

            {/* Step Pipeline */}
            <div className="grid grid-cols-5 gap-1.5 text-[10px] font-mono text-center">
              <div className={`p-1.5 rounded-lg border ${processStage === 'FINDING ROOM' ? 'bg-purple-600 text-white border-purple-400 font-bold' : 'bg-white/5 text-white/40 border-white/5'}`}>
                1. FIND
              </div>
              <div className={`p-1.5 rounded-lg border ${processStage === 'CHECKING ROOM STATUS' ? 'bg-purple-600 text-white border-purple-400 font-bold' : 'bg-white/5 text-white/40 border-white/5'}`}>
                2. STATUS
              </div>
              <div className={`p-1.5 rounded-lg border ${processStage === 'CHECKING CAPACITY' ? 'bg-purple-600 text-white border-purple-400 font-bold' : 'bg-white/5 text-white/40 border-white/5'}`}>
                3. CAPACITY
              </div>
              <div className={`p-1.5 rounded-lg border ${processStage === 'JOINING ROOM' ? 'bg-purple-600 text-white border-purple-400 font-bold' : 'bg-white/5 text-white/40 border-white/5'}`}>
                4. JOIN
              </div>
              <div className={`p-1.5 rounded-lg border ${processStage === 'LOADING VIDEO & SYNCING' ? 'bg-emerald-600 text-white border-emerald-400 font-bold' : 'bg-white/5 text-white/40 border-white/5'}`}>
                5. SYNC
              </div>
            </div>
          </div>
        )}

        {/* Room Full Error Display */}
        {isFullError && (
          <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 space-y-3 animate-in fade-in">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
              <Lock className="w-4 h-4" />
              <span>🔒 Room Full ({isFullError.count}/{isFullError.max} Watching)</span>
            </div>
            <p className="text-xs text-white/70 font-light leading-relaxed">
              Room <span className="font-mono font-bold text-white">{isFullError.roomId}</span> has reached its maximum capacity of <span className="font-bold text-white">{isFullError.max} viewers</span>. No more participants can enter at this time.
            </p>
          </div>
        )}

        {/* General Error */}
        {errorMessage && !isFullError && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Info Card: Zero Setup for Joiners */}
      <div className="p-6 rounded-3xl bg-white/5 border border-white/10 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-indigo-300">
          <Film className="w-4 h-4" />
          <span>Zero Configuration Required</span>
        </div>
        <p className="text-xs text-white/50 font-light leading-relaxed">
          As a participant, you do not need to enter or paste any video links. The host’s movie, title, poster, playback time, and duration will automatically be synchronized to your screen upon joining.
        </p>
      </div>
    </div>
  );
};
