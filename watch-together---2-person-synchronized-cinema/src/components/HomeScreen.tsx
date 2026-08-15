import React from 'react';
import { Play, Users, Link2, Sparkles, Shield, Film, Zap, ArrowRight } from 'lucide-react';

interface HomeScreenProps {
  onSelectCreateRoom: () => void;
  onSelectJoinRoom: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onSelectCreateRoom,
  onSelectJoinRoom,
}) => {
  return (
    <div id="home-screen" className="relative min-h-[calc(100vh-4.5rem)] flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl w-full mx-auto space-y-10 text-center">
        {/* Subtle Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-indigo-300 text-xs font-medium backdrop-blur-xl shadow-lg">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-spin" style={{ animationDuration: '12s' }} />
          <span>Synchronized Multi-Viewer Watch Party Experience</span>
        </div>

        {/* Hero Title & Subtitle */}
        <div className="space-y-4">
          <h1 className="text-4xl sm:text-6xl font-light tracking-tight text-white leading-tight">
            Watch Movies Together{' '}
            <span className="font-bold bg-gradient-to-r from-indigo-400 via-rose-300 to-indigo-300 bg-clip-text text-transparent">
              In Perfect Sync
            </span>
          </h1>
          <p className="text-white/60 text-base sm:text-lg max-w-2xl mx-auto font-light leading-relaxed">
            Synchronized play, pause, seek, and real-time chat. Choose your room capacity and enjoy high-definition cinema with your friends anywhere.
          </p>
        </div>

        {/* Two Large Main Options / Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 text-left">
          {/* Card 1: 🎬 CREATE ROOM */}
          <button
            id="home-create-room-card"
            type="button"
            onClick={onSelectCreateRoom}
            className="group relative flex flex-col justify-between p-8 rounded-3xl bg-gradient-to-br from-indigo-950/40 via-white/5 to-white/5 border border-indigo-500/30 hover:border-indigo-500/80 shadow-2xl hover:shadow-indigo-500/20 hover:scale-[1.02] active:scale-[0.99] transition-all duration-300 backdrop-blur-xl cursor-pointer"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-14 h-14 rounded-2xl bg-indigo-600/90 text-white flex items-center justify-center shadow-lg shadow-indigo-600/40 group-hover:scale-110 transition-transform">
                  <Play className="w-7 h-7 fill-white ml-0.5" />
                </div>
                <span className="px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-semibold uppercase tracking-wider">
                  Host New Party
                </span>
              </div>

              <div className="space-y-2 pt-2">
                <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight flex items-center gap-2">
                  <span>🎬 CREATE ROOM</span>
                </h2>
                <p className="text-sm text-white/60 font-light leading-relaxed">
                  Paste your movie link, choose capacity (2 to 5 viewers), and generate an instant shareable room with real-time video sync.
                </p>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-white/10 flex items-center justify-between text-indigo-400 text-sm font-medium">
              <span>Setup Video & Room Capacity</span>
              <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center group-hover:translate-x-1 transition-transform">
                <ArrowRight className="w-4 h-4 text-indigo-300" />
              </div>
            </div>
          </button>

          {/* Card 2: 🔗 JOIN ROOM */}
          <button
            id="home-join-room-card"
            type="button"
            onClick={onSelectJoinRoom}
            className="group relative flex flex-col justify-between p-8 rounded-3xl bg-gradient-to-br from-purple-950/40 via-white/5 to-white/5 border border-purple-500/30 hover:border-purple-500/80 shadow-2xl hover:shadow-purple-500/20 hover:scale-[1.02] active:scale-[0.99] transition-all duration-300 backdrop-blur-xl cursor-pointer"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-14 h-14 rounded-2xl bg-purple-600/90 text-white flex items-center justify-center shadow-lg shadow-purple-600/40 group-hover:scale-110 transition-transform">
                  <Link2 className="w-7 h-7 text-white" />
                </div>
                <span className="px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-300 text-xs font-semibold uppercase tracking-wider">
                  Join with Code or Link
                </span>
              </div>

              <div className="space-y-2 pt-2">
                <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight flex items-center gap-2">
                  <span>🔗 JOIN ROOM</span>
                </h2>
                <p className="text-sm text-white/60 font-light leading-relaxed">
                  Have an invite link or 6-digit room code? Enter now to automatically load the video and sync with other participants.
                </p>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-white/10 flex items-center justify-between text-purple-400 text-sm font-medium">
              <span>Enter Room Code or Link</span>
              <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center group-hover:translate-x-1 transition-transform">
                <ArrowRight className="w-4 h-4 text-purple-300" />
              </div>
            </div>
          </button>
        </div>

        {/* Feature Highlights Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 text-left">
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
            <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold uppercase tracking-wider">
              <Film className="w-4 h-4" />
              <span>Universal Video Detection</span>
            </div>
            <p className="text-xs text-white/50 font-light leading-relaxed">
              Supports MP4, WebM, HLS streams, YouTube & Vimeo with auto-detected poster, title and runtime.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
              <Users className="w-4 h-4" />
              <span>2 to 5 Room Capacity</span>
            </div>
            <p className="text-xs text-white/50 font-light leading-relaxed">
              Choose your custom party size limit with automatic capacity protection and live watcher counter.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
            <div className="flex items-center gap-2 text-rose-400 text-xs font-bold uppercase tracking-wider">
              <Zap className="w-4 h-4" />
              <span>Zero-Lag Real-Time Sync</span>
            </div>
            <p className="text-xs text-white/50 font-light leading-relaxed">
              Every play, pause, speed adjustment, and seek synchronizes across all devices with live chat.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
