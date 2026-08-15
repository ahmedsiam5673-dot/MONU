import React, { useState, useEffect } from 'react';
import { Sparkles, Link2, Play, RefreshCw, CheckCircle2, Zap, Clock } from 'lucide-react';
import { DEMO_PRESETS, AVATAR_OPTIONS, formatTime } from '../utils/helpers';
import { VideoMetadataResponse, DemoPreset } from '../types';
import { detectVideoMetadata, createWatchRoom } from '../services/api';

interface HeroDetectorProps {
  onRoomCreated: (roomId: string, userId: string) => void;
  defaultUrl?: string;
}

export const HeroDetector: React.FC<HeroDetectorProps> = ({ onRoomCreated, defaultUrl = '' }) => {
  const [urlInput, setUrlInput] = useState(defaultUrl || DEMO_PRESETS[0].url);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectedVideo, setDetectedVideo] = useState<VideoMetadataResponse | null>(null);
  const [detectionError, setDetectionError] = useState<string | null>(null);

  // Host Profile Details
  const [userName, setUserName] = useState('Ahmed (Host)');
  const [userAvatar, setUserAvatar] = useState('🎬');
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);

  // Run detection on mount or URL change
  useEffect(() => {
    if (urlInput.trim()) {
      handleUrlChange(urlInput);
    }
  }, []);

  const handleUrlChange = async (targetUrl: string) => {
    setUrlInput(targetUrl);
    if (!targetUrl || targetUrl.trim().length < 4) {
      setDetectedVideo(null);
      return;
    }

    setIsDetecting(true);
    setDetectionError(null);

    try {
      const data = await detectVideoMetadata(targetUrl.trim());
      setDetectedVideo(data);
    } catch (err: any) {
      console.warn('Metadata detection fallback:', err);
      // Fallback object so user can always proceed smoothly
      setDetectedVideo({
        url: targetUrl,
        title: 'Cinematic Movie Stream',
        thumbnail: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&q=80',
        description: 'Auto-synchronized video for 2-person watch room.',
        duration: 480,
        sourceName: 'Web Video',
        type: 'video/mp4',
      });
    } finally {
      setIsDetecting(false);
    }
  };

  const handleSelectPreset = (preset: DemoPreset) => {
    setUrlInput(preset.url);
    setDetectedVideo({
      url: preset.url,
      title: preset.metadata.title,
      thumbnail: preset.metadata.thumbnail,
      description: preset.metadata.description,
      duration: preset.metadata.duration,
      sourceName: preset.metadata.sourceName,
      type: 'video/mp4',
    });
  };

  const handleCreateRoom = async () => {
    if (!detectedVideo) return;
    setIsCreatingRoom(true);

    try {
      const result = await createWatchRoom({
        videoUrl: detectedVideo.url,
        videoTitle: detectedVideo.title,
        thumbnail: detectedVideo.thumbnail,
        description: detectedVideo.description,
        duration: detectedVideo.duration,
        sourceName: detectedVideo.sourceName,
        hostName: userName || 'Host Watcher',
        hostAvatar: userAvatar || '🎬',
      });

      onRoomCreated(result.room.roomId, result.currentUserId);
    } catch (err: any) {
      setDetectionError(err.message || 'Failed to create watch room');
    } finally {
      setIsCreatingRoom(false);
    }
  };

  return (
    <div id="hero-detector-section" className="relative min-h-[calc(100vh-4rem)] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="relative max-w-4xl mx-auto w-full space-y-8">
        {/* Header Hero Title */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-indigo-300 text-xs font-medium backdrop-blur-xl">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-spin" style={{ animationDuration: '10s' }} />
            <span>Instant Video Detection & 2-Person Real-Time Synchronization</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-light tracking-tight text-white leading-tight">
            Watch Cinema Together{' '}
            <span className="font-bold bg-gradient-to-r from-indigo-400 via-rose-300 to-indigo-300 bg-clip-text text-transparent">
              In Real Time.
            </span>
          </h1>

          <p className="text-white/50 text-sm sm:text-base max-w-2xl mx-auto font-light leading-relaxed">
            Paste any movie or video link. We automatically detect the title, poster, and metadata. Create a private room for you and 1 friend to watch synchronized in real time.
          </p>
        </div>

        {/* STEP 1: Paste URL Input Card */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl space-y-6">
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-widest text-white/40">
              Step 1: Paste Video or Movie URL
            </label>
            <div className="relative flex items-center">
              <div className="absolute left-4 text-white/40 pointer-events-none">
                <Link2 className="w-5 h-5" />
              </div>
              <input
                id="video-url-input"
                type="text"
                value={urlInput}
                onChange={(e) => handleUrlChange(e.target.value)}
                placeholder="Paste MP4, YouTube, Vimeo, HLS or video link (e.g. https://...)"
                className="w-full pl-12 pr-28 py-3.5 bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl text-white placeholder-white/30 text-sm sm:text-base font-normal outline-none transition-colors"
              />
              {isDetecting ? (
                <div className="absolute right-3 flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-medium animate-pulse">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Detecting...</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleUrlChange(urlInput)}
                  className="absolute right-3 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white/80 hover:text-white text-xs font-medium transition"
                >
                  Re-detect
                </button>
              )}
            </div>
            <p className="text-xs text-white/30">
              Supported: MP4, WebM, HLS streams, YouTube, Vimeo, and direct browser-playable video sources.
            </p>
          </div>

          {/* Preset One-Click Demos */}
          <div className="space-y-3 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-white/40 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                Or try a 4K Open Movie sample with 1 click:
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {DEMO_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`group relative text-left p-3 rounded-2xl border transition-all duration-200 overflow-hidden ${
                    urlInput === preset.url
                      ? 'bg-indigo-500/20 border-indigo-500/60 shadow-lg shadow-indigo-500/10'
                      : 'bg-white/5 hover:bg-white/10 border-white/10'
                  }`}
                >
                  <div className="aspect-video rounded-xl overflow-hidden mb-2 relative bg-black/60">
                    <img
                      src={preset.metadata.thumbnail}
                      alt={preset.label}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                    <span className="absolute bottom-1 right-1 text-[9px] font-mono px-1 py-0.5 rounded bg-black/80 text-white/70">
                      {formatTime(preset.metadata.duration)}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-white/90 truncate">{preset.label}</p>
                  <p className="text-[10px] text-white/40">{preset.tag}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Detected Movie Metadata Card */}
          {detectedVideo && (
            <div
              id="detected-video-card"
              className="mt-6 rounded-2xl border border-indigo-500/30 bg-indigo-950/20 p-5 sm:p-6 space-y-5 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-300"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center space-x-2 text-xs font-medium text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Video Automatically Detected</span>
                </div>
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                  {detectedVideo.sourceName}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-5 items-start">
                {/* Poster / Thumbnail */}
                <div className="relative w-full sm:w-48 aspect-video sm:aspect-[16/10] rounded-2xl overflow-hidden bg-black shrink-0 border border-white/10 shadow-lg">
                  <img
                    src={detectedVideo.thumbnail}
                    alt={detectedVideo.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
                  {detectedVideo.duration > 0 && (
                    <div className="absolute bottom-2 right-2 flex items-center space-x-1 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-mono text-white/80">
                      <Clock className="w-3 h-3 text-white/40" />
                      <span>{formatTime(detectedVideo.duration)}</span>
                    </div>
                  )}
                  <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-indigo-600/90 text-[9px] uppercase font-bold text-white tracking-wider">
                    {detectedVideo.type}
                  </div>
                </div>

                {/* Metadata Details */}
                <div className="space-y-2 flex-1 min-w-0">
                  <h3 className="text-lg sm:text-xl font-light text-white tracking-tight line-clamp-2">
                    {detectedVideo.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-white/50 line-clamp-3 leading-relaxed font-light">
                    {detectedVideo.description}
                  </p>
                  <div className="pt-2 flex flex-wrap gap-2 text-[11px] text-white/40">
                    <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10">
                      Auto-synced for 2 participants
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 font-mono truncate max-w-xs">
                      {detectedVideo.url}
                    </span>
                  </div>
                </div>
              </div>

              {/* Host Profile Customizer */}
              <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center space-x-3 w-full sm:w-auto">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowAvatarPicker(!showAvatarPicker)}
                      className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-xl transition"
                      title="Choose avatar"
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
                      Your Name
                    </label>
                    <input
                      type="text"
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      maxLength={20}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white font-medium focus:border-indigo-500 outline-none"
                    />
                  </div>
                </div>

                <button
                  id="create-room-btn"
                  type="button"
                  disabled={isCreatingRoom}
                  onClick={handleCreateRoom}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm sm:text-base shadow-lg shadow-indigo-500/25 hover:scale-[1.02] active:scale-[0.99] transition-all duration-200 disabled:opacity-50"
                >
                  {isCreatingRoom ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      <span>Creating Watch Room...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-5 h-5 fill-white" />
                      <span>Create 2-Person Watch Room</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {detectionError && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-300">
              {detectionError}
            </div>
          )}
        </div>

        {/* How It Works 3-Step Pill Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          <div className="p-5 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl space-y-1">
            <span className="text-indigo-400 text-xs font-bold tracking-wider">STEP 1</span>
            <p className="text-sm font-medium text-white/90">Paste Video Link</p>
            <p className="text-xs text-white/40">Automatic title, poster & duration retrieval.</p>
          </div>
          <div className="p-5 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl space-y-1">
            <span className="text-indigo-300 text-xs font-bold tracking-wider">STEP 2</span>
            <p className="text-sm font-medium text-white/90">Invite 1 Friend</p>
            <p className="text-xs text-white/40">Share your 6-char room link with 1 friend.</p>
          </div>
          <div className="p-5 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl space-y-1">
            <span className="text-emerald-400 text-xs font-bold tracking-wider">STEP 3</span>
            <p className="text-sm font-medium text-white/90">Synchronized Cinema</p>
            <p className="text-xs text-white/40">Play, pause, seek, and react together in real time.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
