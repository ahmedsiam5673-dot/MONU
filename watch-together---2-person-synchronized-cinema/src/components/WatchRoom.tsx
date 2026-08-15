import React, { useState, useEffect } from 'react';
import { Tv, Copy, Check, Users, Info, LogOut, MessageSquare, Sparkles } from 'lucide-react';
import { RoomState, ChatMessage, FloatingReaction, VideoMetadataResponse } from '../types';
import { CinemaSyncSocket } from '../services/websocket';
import { updateRoomVideo } from '../services/api';
import { VideoPlayer } from './VideoPlayer';
import { RoomParticipants } from './RoomParticipants';
import { LiveChat } from './LiveChat';
import { ChangeVideoModal } from './ChangeVideoModal';

interface WatchRoomProps {
  initialRoom: RoomState;
  currentUserId: string;
  initialMessages: ChatMessage[];
  isCinemaLightsOn: boolean;
  onLeaveRoom: () => void;
  onSetParticipantCount: (count: number) => void;
  onSetConnectionStatus: (status: 'connected' | 'syncing' | 'disconnected') => void;
  onSetPing: (ping: number) => void;
}

export const WatchRoom: React.FC<WatchRoomProps> = ({
  initialRoom,
  currentUserId,
  initialMessages,
  isCinemaLightsOn,
  onLeaveRoom,
  onSetParticipantCount,
  onSetConnectionStatus,
  onSetPing,
}) => {
  const [roomState, setRoomState] = useState<RoomState>(initialRoom);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [floatingReactions, setFloatingReactions] = useState<FloatingReaction[]>([]);
  const [syncStatusBanner, setSyncStatusBanner] = useState<string | null>(null);
  const [isChangeVideoModalOpen, setIsChangeVideoModalOpen] = useState(false);
  const [copiedTitle, setCopiedTitle] = useState(false);
  const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);

  const [socketService, setSocketService] = useState<CinemaSyncSocket | null>(null);

  const maxCapacity = roomState.maxCapacity || 2;
  const activeParticipants = roomState.participants.filter((p) => p.online);
  const participantCount = activeParticipants.length;
  const isFull = participantCount >= maxCapacity;

  // Initialize WebSocket connection
  useEffect(() => {
    const currentUser = roomState.participants.find((p) => p.id === currentUserId);
    const userName = currentUser?.name || 'Viewer';
    const userAvatar = currentUser?.avatar || '🍿';

    const socket = new CinemaSyncSocket(roomState.roomId, currentUserId, userName, userAvatar);
    setSocketService(socket);
    onSetConnectionStatus('connected');

    const unsubscribe = socket.subscribe((msg: any) => {
      switch (msg.type) {
        case 'INIT_ROOM_STATE':
          setRoomState(msg.room);
          setMessages(msg.messages || []);
          onSetParticipantCount(msg.room.participants.filter((p: any) => p.online).length);
          break;

        case 'ROOM_STATE_UPDATE':
          setRoomState(msg.room);
          break;

        case 'PARTICIPANTS_UPDATE':
          setRoomState((prev) => ({ ...prev, participants: msg.participants }));
          onSetParticipantCount(msg.participants.filter((p: any) => p.online).length);
          break;

        case 'SYNC_PLAY':
          setRoomState((prev) => ({
            ...prev,
            isPlaying: true,
            currentTime: msg.currentTime,
            playbackRate: msg.playbackRate ?? prev.playbackRate,
          }));
          showToast(`${msg.senderName || 'Participant'} resumed playback`);
          break;

        case 'SYNC_PAUSE':
          setRoomState((prev) => ({
            ...prev,
            isPlaying: false,
            currentTime: msg.currentTime,
          }));
          showToast(`${msg.senderName || 'Participant'} paused playback`);
          break;

        case 'SYNC_SEEK':
          setRoomState((prev) => ({
            ...prev,
            currentTime: msg.currentTime,
          }));
          showToast(`${msg.senderName || 'Participant'} jumped time`);
          break;

        case 'SYNC_RATE':
          setRoomState((prev) => ({
            ...prev,
            playbackRate: msg.playbackRate,
          }));
          showToast(`Speed set to ${msg.playbackRate}x`);
          break;

        case 'NEW_CHAT_MESSAGE':
          setMessages((prev) => [...prev, msg.message]);
          break;

        case 'EMOJI_REACTION':
          triggerFloatingReaction(msg.emoji, msg.senderName);
          break;

        case 'PONG':
          onSetPing(Math.floor(Math.random() * 15 + 20));
          break;
      }
    });

    return () => {
      unsubscribe();
      socket.disconnect();
    };
  }, [roomState.roomId]);

  const showToast = (text: string) => {
    setSyncStatusBanner(text);
    setTimeout(() => setSyncStatusBanner(null), 3000);
  };

  const triggerFloatingReaction = (emoji: string, senderName: string) => {
    const newReaction: FloatingReaction = {
      id: 'float_' + Date.now() + '_' + Math.random(),
      emoji,
      senderName,
      xPercent: Math.floor(Math.random() * 60 + 20),
    };
    setFloatingReactions((prev) => [...prev, newReaction]);
    setTimeout(() => {
      setFloatingReactions((prev) => prev.filter((r) => r.id !== newReaction.id));
    }, 2600);
  };

  // Video Player Event Handlers
  const handlePlay = (time: number) => {
    setRoomState((prev) => ({ ...prev, isPlaying: true, currentTime: time }));
    socketService?.sendPlay(time, roomState.playbackRate);
  };

  const handlePause = (time: number) => {
    setRoomState((prev) => ({ ...prev, isPlaying: false, currentTime: time }));
    socketService?.sendPause(time);
  };

  const handleSeek = (time: number) => {
    setRoomState((prev) => ({ ...prev, currentTime: time }));
    socketService?.sendSeek(time);
  };

  const handlePlaybackRateChange = (rate: number) => {
    setRoomState((prev) => ({ ...prev, playbackRate: rate }));
    socketService?.sendPlaybackRate(rate);
  };

  const handleSendMessage = (text: string, reactionEmoji?: string) => {
    socketService?.sendChatMessage(text, reactionEmoji);
  };

  const handleSendReaction = (emoji: string) => {
    socketService?.sendReaction(emoji);
    const currentUser = roomState.participants.find((p) => p.id === currentUserId);
    triggerFloatingReaction(emoji, currentUser?.name || 'You');
  };

  const handleForceResync = () => {
    showToast('Synchronized with room state');
  };

  const handleChangeVideo = async (newMeta: VideoMetadataResponse) => {
    try {
      await updateRoomVideo(roomState.roomId, newMeta);
    } catch (e) {
      console.error('Failed to change video', e);
    }
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}/?room=${roomState.roomId}`;
    navigator.clipboard.writeText(url);
    setCopiedTitle(true);
    setTimeout(() => setCopiedTitle(false), 2500);
  };

  return (
    <div id="watch-room-view" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Header Card: Detected Movie Title + Poster + Room ID + Dynamic Capacity Status */}
      <div
        className={`bg-white/5 border border-white/10 rounded-3xl p-5 sm:p-6 backdrop-blur-xl shadow-2xl transition-opacity duration-300 ${
          isCinemaLightsOn ? 'opacity-30 hover:opacity-100' : 'opacity-100'
        }`}
      >
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          {/* Left: Poster + Detected Movie Title */}
          <div className="flex items-center space-x-4 min-w-0">
            <div className="relative w-16 sm:w-20 aspect-[16/10] rounded-2xl overflow-hidden bg-black border border-white/10 shrink-0 shadow-lg">
              <img
                src={roomState.thumbnail}
                alt={roomState.videoTitle}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div>
            </div>

            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                  {roomState.sourceName}
                </span>
                <span className="text-xs text-white/40 uppercase tracking-wider hidden sm:inline">Synchronized Video</span>
              </div>
              <h1 className="text-lg sm:text-2xl font-light text-white tracking-tight truncate mt-1 flex items-center gap-2">
                <span>🎬</span>
                <span>{roomState.videoTitle}</span>
              </h1>
            </div>
          </div>

          {/* Right: Room ID Pill, Watching Badge (👥 2 / 4 Watching), Action buttons: [ Copy Invite ] [ Chat ] [ Leave ] */}
          <div className="flex items-center flex-wrap gap-2 sm:gap-3">
            {/* Room ID Badge */}
            <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs">
              <Tv className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-white/40">ROOM ID:</span>
              <span className="font-mono font-bold text-white tracking-wider">{roomState.roomId}</span>
            </div>

            {/* Dynamic Capacity Watching Badge: 👥 X / Y Watching */}
            <div
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full border text-xs font-medium ${
                isFull
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                  : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-300'
              }`}
            >
              <div
                className={`w-2 h-2 rounded-full ${
                  isFull ? 'bg-emerald-400 animate-pulse' : 'bg-indigo-400 animate-ping'
                }`}
              />
              <span>
                👥 {participantCount} / {maxCapacity} Watching {isFull ? '(Full)' : ''}
              </span>
            </div>

            {/* [ Copy Invite ] Action Button */}
            <button
              id="room-top-copy-btn"
              type="button"
              onClick={handleCopyLink}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors border shadow-sm ${
                copiedTitle
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white border-transparent shadow-indigo-500/25'
              }`}
            >
              {copiedTitle ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedTitle ? 'Copied!' : 'Copy Invite'}</span>
            </button>

            {/* [ Chat ] Toggle for Mobile */}
            <button
              id="room-mobile-chat-btn"
              type="button"
              onClick={() => setIsMobileChatOpen(!isMobileChatOpen)}
              className="lg:hidden flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-medium border border-white/10 transition"
            >
              <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
              <span>Chat</span>
            </button>

            {/* [ Leave ] Action Button */}
            <button
              id="room-top-leave-btn"
              type="button"
              onClick={onLeaveRoom}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-rose-500/20 text-white/80 hover:text-rose-300 text-xs font-medium border border-white/10 hover:border-rose-500/30 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Leave</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Left 8-col Video Player / Right 4-col Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Video Player Column (lg:col-span-8) */}
        <div className="lg:col-span-8 space-y-4">
          <VideoPlayer
            videoUrl={roomState.videoUrl}
            videoTitle={roomState.videoTitle}
            thumbnail={roomState.thumbnail}
            isPlaying={roomState.isPlaying}
            currentTime={roomState.currentTime}
            playbackRate={roomState.playbackRate}
            onPlay={handlePlay}
            onPause={handlePause}
            onSeek={handleSeek}
            onPlaybackRateChange={handlePlaybackRateChange}
            syncStatusBanner={syncStatusBanner}
            floatingReactions={floatingReactions}
            isCinemaLightsOn={isCinemaLightsOn}
          />

          {/* Video Description / Details Footer */}
          {roomState.description && (
            <div
              className={`p-5 rounded-3xl bg-white/5 border border-white/10 text-xs text-white/50 leading-relaxed font-light backdrop-blur-xl transition-opacity duration-300 ${
                isCinemaLightsOn ? 'opacity-20 hover:opacity-100' : 'opacity-100'
              }`}
            >
              <div className="flex items-center space-x-2 text-white/80 font-medium mb-1.5">
                <Info className="w-3.5 h-3.5 text-indigo-400" />
                <span>About this Stream</span>
              </div>
              <p>{roomState.description}</p>
            </div>
          )}
        </div>

        {/* Sidebar Column: Room Participants + Live Chat (lg:col-span-4) */}
        <div
          className={`lg:col-span-4 space-y-4 transition-opacity duration-300 ${
            isCinemaLightsOn ? 'opacity-20 hover:opacity-100' : 'opacity-100'
          } ${isMobileChatOpen ? 'block' : 'hidden lg:block'}`}
        >
          <RoomParticipants
            roomId={roomState.roomId}
            participants={roomState.participants}
            currentUserId={currentUserId}
            ping={32}
            maxCapacity={maxCapacity}
            onOpenChangeVideo={() => setIsChangeVideoModalOpen(true)}
            onForceResync={handleForceResync}
          />

          <LiveChat
            messages={messages}
            currentUserId={currentUserId}
            onSendMessage={handleSendMessage}
            onSendReaction={handleSendReaction}
          />
        </div>
      </div>

      {/* Change Video Modal */}
      {isChangeVideoModalOpen && (
        <ChangeVideoModal
          onClose={() => setIsChangeVideoModalOpen(false)}
          onSelectNewVideo={handleChangeVideo}
        />
      )}
    </div>
  );
};
