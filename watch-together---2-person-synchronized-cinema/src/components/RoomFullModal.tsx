import React from 'react';
import { Users, Play, Home, Lock } from 'lucide-react';

interface RoomFullModalProps {
  roomId: string;
  maxCapacity?: number;
  onCreateNewRoom: () => void;
  onGoHome: () => void;
}

export const RoomFullModal: React.FC<RoomFullModalProps> = ({
  roomId,
  maxCapacity = 2,
  onCreateNewRoom,
  onGoHome,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="max-w-md w-full bg-[#0a0a12]/95 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl shadow-black/90 text-center">
        {/* Warning Icon */}
        <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-300">
          <Lock className="w-7 h-7" />
        </div>

        {/* Text */}
        <div className="space-y-2">
          <h2 className="text-2xl font-light text-white tracking-tight">
            🔒 Room Full ({maxCapacity}/{maxCapacity})
          </h2>
          <p className="text-xs sm:text-sm text-white/60 font-light leading-relaxed">
            Room <span className="font-mono font-bold text-indigo-300">{roomId}</span> has reached its maximum capacity of <span className="font-bold text-white">{maxCapacity} viewers</span>.
          </p>
          <p className="text-xs text-white/40 font-light">
            You can create a new watch room or join a different active room with available slots.
          </p>
        </div>

        {/* Buttons */}
        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            onClick={onCreateNewRoom}
            className="w-full flex items-center justify-center space-x-2 py-3.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm shadow-lg shadow-indigo-500/25 transition cursor-pointer"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>Create a New Room</span>
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="w-full flex items-center justify-center space-x-2 py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-white/80 hover:text-white font-medium text-xs border border-white/10 transition cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Return to Home</span>
          </button>
        </div>
      </div>
    </div>
  );
};
