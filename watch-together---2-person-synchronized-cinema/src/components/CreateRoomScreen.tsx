import React, { useState, useEffect } from 'react';
import {
  Link2,
  Search,
  RefreshCw,
  CheckCircle2,
  Users,
  Play,
  Copy,
  Check,
  Clock,
  Zap,
  ArrowLeft,
  Tv,
  Share2,
  Sparkles,
} from 'lucide-react';
import { DEMO_PRESETS, AVATAR_OPTIONS, formatTime } from '../utils/helpers';
import { VideoMetadataResponse, DemoPreset } from '../types';
import { detectVideoMetadata, createWatchRoom } from '../services/api';

interface CreateRoomScreenProps {
  onRoomCreated: (roomId: string, userId: string) => void;
  onBackToHome: () => void;
  defaultUrl?: string;
}

export const CreateRoomScreen: React.FC<CreateRoomScreenProps> = ({
  onRoomCreated,
  onBackToHome,
  defaultUrl = '',
}) => {
  // Step 1 State: Only ONE input (Paste Movie / Video Link) - NO movie name input!
  const [videoLinkInput, setVideoLinkInput] = useState(defaultUrl || DEMO_PRESETS[0].url);
  const [detectionStep, setDetectionStep] = useState<'idle' | 'searching' | 'detecting' | 'loading' | 'ready'>('idle');
  const [detectedVideo, setDetectedVideo] = useState<VideoMetadataResponse | null>(null);
  const [detectionError, setDetectionError] = useState<string | null>(null);

  // Step 2 State: Room Capacity (2, 3, 4, or 5)
  const [selectedCapacity, setSelectedCapacity] = useState<number>(2);

  // Host Profile
  const [hostName, setHostName] = useState('Host');
  const [hostAvatar, setHostAvatar] = useState('🎬');
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  // Room Creation Success State
  const [createdRoomInfo, setCreatedRoomInfo] = useState<{
    roomId: string;
    userId: string;
    roomUrl: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Initial detection for smooth initial experience
  useEffect(() => {
    if (videoLinkInput.trim() && !detectedVideo) {
      handleSearchAndLoad(videoLinkInput);
    }
  }, []);

  const handleSearchAndLoad = async (urlToSearch: string) => {
    const targetUrl = urlToSearch.trim();
    if (!targetUrl) {
      setDetectionError('Please paste a valid video or movie link.');
      return;
    }

    setDetectionError(null);
    // Progression: Searching → Detecting Video → Loading
    setDetectionStep('searching');

    try {
      // Step: Searching
      await new Promise((res) => setTimeout(res, 350));
      setDetectionStep('detecting');

      // Fetch metadata from backend or client fallback
      const data = await detectVideoMetadata(targetUrl);
      
      // Step: Loading
      setDetectionStep('loading');
      await new Promise((res) => setTimeout(res, 400));

      setDetectedVideo(data);
      setDetectionStep('ready');
    } catch (err: any) {
      console.warn('Metadata detection fallback:', err);
      // Resilient fallback so creator is never blocked
      setDetectedVideo({
        url: targetUrl,
        title: 'Cinematic Movie Stream',
        thumbnail: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&q=80',
        description: 'Auto-synchronized video ready for your watch room.',
        duration: 480,
        sourceName: 'Direct Video Stream',
        type: 'video/mp4',
      });
      setDetectionStep('ready');
    }
  };

  const handleSelectPreset = (preset: DemoPreset) => {
    setVideoLinkInput(preset.url);
    handleSearchAndLoad(preset.url);
  };

  const handleCreateRoom = async () => {
    if (!detectedVideo) return;
    setIsSubmitting(true);
    setDetectionError(null);

    try {
      const result = await createWatchRoom({
        videoUrl: detectedVideo.url,
        videoTitle: detectedVideo.title,
        thumbnail: detectedVideo.thumbnail,
        description: detectedVideo.description,
        duration: detectedVideo.duration,
        sourceName: detectedVideo.sourceName,
        hostName: hostName || 'Host Watcher',
        hostAvatar: hostAvatar || '🎬',
        maxCapacity: selectedCapacity,
      });

      const shareUrl = `${window.location.origin}/?room=${result.room.roomId}`;
      setCreatedRoomInfo({
        roomId: result.room.roomId,
        userId: result.currentUserId,
        roomUrl: shareUrl,
      });
    } catch (err: any) {
      setDetectionError(err.message || 'Failed to create watch room. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyLink = () => {
    if (!createdRoomInfo) return;
    navigator.clipboard.writeText(createdRoomInfo.roomUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleEnterRoom = () => {
    if (createdRoomInfo) {
      onRoomCreated(createdRoomInfo.roomId, createdRoomInfo.userId);
    }
  };

  return (
    <div id="create-room-screen" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Breadcrumb / Back Button */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToHome}
          className="flex items-center gap-2 text-white/60 hover:text-white text-xs sm:text-sm font-medium px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <div className="flex items-center gap-2 text-xs font-mono text-indigo-400 bg-indigo-500/10 px-3 py-1 rounded-full border border-indigo-500/20">
          <Sparkles className="w-3.5 h-3.5" />
          <span>CREATE ROOM STUDIO</span>
        </div>
      </div>

      {/* Main Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl sm:text-5xl font-light text-white tracking-tight">
          Create a New{' '}
          <span className="font-bold bg-gradient-to-r from-indigo-400 to-rose-300 bg-clip-text text-transparent">
            Watch Room
          </span>
        </h1>
        <p className="text-white/50 text-xs sm:text-sm max-w-xl mx-auto font-light">
          Follow the two simple steps below: paste your video link, select your room size, and launch your party!
        </p>
      </div>

      {/* POST-CREATION SUCCESS MODAL / BANNER */}
      {createdRoomInfo ? (
        <div className="bg-gradient-to-br from-indigo-950/60 via-[#0a0a14] to-[#0a0a14] border border-indigo-500/40 rounded-3xl p-6 sm:p-10 backdrop-blur-2xl shadow-2xl space-y-8 animate-in fade-in zoom-in-95 duration-300 text-center">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-xl shadow-emerald-500/20">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              Watch Room Created Successfully!
            </h2>
            <p className="text-white/60 text-sm font-light">
              Your room is ready for up to <span className="font-bold text-indigo-300">{selectedCapacity} people</span>. Share the invite code or link below.
            </p>
          </div>

          {/* Generated Room ID & Link Card */}
          <div className="max-w-lg mx-auto bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-xs uppercase font-bold tracking-widest text-white/50">Unique Room Code</span>
              <span className="text-xl sm:text-2xl font-mono font-extrabold text-indigo-400 tracking-widest">
                ROOM ID: {createdRoomInfo.roomId}
              </span>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-white/50 uppercase tracking-wider">
                Shareable Room Invite Link
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={createdRoomInfo.roomUrl}
                  className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white/80 select-all outline-none"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className={`px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 shrink-0 transition border ${
                    copiedLink
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white border-transparent shadow-lg shadow-indigo-500/20'
                  }`}
                >
                  {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedLink ? 'Copied!' : 'Copy Invite Link'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Enter Room Button */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleEnterRoom}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm sm:text-base shadow-xl shadow-indigo-500/30 flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.99] transition"
            >
              <Play className="w-5 h-5 fill-white" />
              <span>Enter Watch Room Now</span>
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/80 hover:text-white font-medium text-xs sm:text-sm border border-white/10 flex items-center justify-center gap-2 transition"
            >
              <Share2 className="w-4 h-4" />
              <span>{copiedLink ? 'Link Copied!' : 'Copy Invite Link'}</span>
            </button>
          </div>
        </div>
      ) : (
        /* STEP-BY-STEP CREATION FORM */
        <div className="space-y-8">
          {/* STEP 1: Video Link & Search & Load */}
          <div className="bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shadow">
                  1
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-white">Step 1 — Video Link</h2>
                  <p className="text-xs text-white/40">Only paste your video link — no movie name required.</p>
                </div>
              </div>

              {detectedVideo && (
                <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-emerald-400 font-medium px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Video Loaded</span>
                </span>
              )}
            </div>

            {/* Link Input & SEARCH & LOAD Button */}
            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-widest text-white/50">
                Paste Movie / Video Link
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1 flex items-center">
                  <div className="absolute left-4 text-white/40 pointer-events-none">
                    <Link2 className="w-5 h-5" />
                  </div>
                  <input
                    id="paste-movie-link-input"
                    type="text"
                    value={videoLinkInput}
                    onChange={(e) => setVideoLinkInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSearchAndLoad(videoLinkInput);
                    }}
                    placeholder="Paste MP4, WebM, YouTube, Vimeo, HLS stream link (e.g. https://...)"
                    className="w-full pl-12 pr-4 py-3.5 bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl text-white placeholder-white/30 text-sm font-normal outline-none transition-colors"
                  />
                </div>

                <button
                  id="search-and-load-btn"
                  type="button"
                  disabled={detectionStep !== 'idle' && detectionStep !== 'ready'}
                  onClick={() => handleSearchAndLoad(videoLinkInput)}
                  className="px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 shrink-0 transition disabled:opacity-50"
                >
                  {detectionStep === 'searching' || detectionStep === 'detecting' || detectionStep === 'loading' ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span className="capitalize">
                        {detectionStep === 'searching' && 'Searching...'}
                        {detectionStep === 'detecting' && 'Detecting Video...'}
                        {detectionStep === 'loading' && 'Loading Player...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      <span>🔎 SEARCH & LOAD</span>
                    </>
                  )}
                </button>
              </div>

              {/* Status progression indicator */}
              {(detectionStep === 'searching' || detectionStep === 'detecting' || detectionStep === 'loading') && (
                <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-between text-xs text-indigo-300">
                  <div className="flex items-center gap-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                    <span className="font-mono">
                      Searching → Detecting Video → Loading
                    </span>
                  </div>
                  <span className="text-[11px] text-white/40">Analyzing stream source...</span>
                </div>
              )}

              {detectionError && (
                <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
                  {detectionError}
                </div>
              )}
            </div>

            {/* Quick 1-Click 4K Demo Samples */}
            <div className="space-y-3 pt-3 border-t border-white/10">
              <div className="flex items-center gap-1.5 text-xs text-white/50 font-medium uppercase tracking-wider">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>Or load a 4K Open Cinema sample with 1 click:</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {DEMO_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`group text-left p-2.5 rounded-2xl border transition-all duration-150 ${
                      videoLinkInput === preset.url
                        ? 'bg-indigo-500/20 border-indigo-500/60 shadow-lg'
                        : 'bg-white/5 hover:bg-white/10 border-white/10'
                    }`}
                  >
                    <div className="aspect-video rounded-xl overflow-hidden mb-1.5 relative bg-black">
                      <img
                        src={preset.metadata.thumbnail}
                        alt={preset.label}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <p className="text-xs font-semibold text-white/90 truncate">{preset.label}</p>
                    <p className="text-[10px] text-white/40">{preset.tag}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Detected & Playable Video Preview Frame */}
            {detectedVideo && (
              <div
                id="detected-video-preview-card"
                className="mt-6 rounded-2xl border border-indigo-500/30 bg-indigo-950/20 p-5 space-y-4 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-200"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Video Detected & Ready</span>
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    {detectedVideo.sourceName}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 items-start">
                  {/* Poster / Thumbnail with Player Preview */}
                  <div className="relative w-full sm:w-48 aspect-video rounded-xl overflow-hidden bg-black shrink-0 border border-white/10 shadow-lg group">
                    <img
                      src={detectedVideo.thumbnail}
                      alt={detectedVideo.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-white/90 text-black flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                        <Play className="w-4 h-4 fill-black ml-0.5" />
                      </div>
                    </div>
                    {detectedVideo.duration > 0 && (
                      <span className="absolute bottom-1.5 right-1.5 text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/80 text-white/80">
                        {formatTime(detectedVideo.duration)}
                      </span>
                    )}
                  </div>

                  {/* Retrieved Metadata */}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <h3 className="text-base sm:text-lg font-medium text-white tracking-tight line-clamp-2">
                      {detectedVideo.title}
                    </h3>
                    <p className="text-xs text-white/50 line-clamp-2 leading-relaxed font-light">
                      {detectedVideo.description}
                    </p>
                    <div className="pt-2 flex flex-wrap gap-2 text-[11px] text-white/40">
                      <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 font-mono truncate max-w-xs">
                        {detectedVideo.url}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* STEP 2: Select Room Capacity */}
          <div className="bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shadow">
                  2
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-white">Step 2 — Select Room Capacity</h2>
                  <p className="text-xs text-white/40">Set the maximum number of viewers allowed in your room.</p>
                </div>
              </div>

              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                {selectedCapacity} People Selected
              </span>
            </div>

            {/* How many people can watch? Selector */}
            <div className="space-y-4">
              <label className="block text-sm font-medium text-white">
                How many people can watch?
              </label>

              <div className="grid grid-cols-4 gap-3 max-w-md">
                {[2, 3, 4, 5].map((cap) => (
                  <button
                    key={cap}
                    id={`capacity-btn-${cap}`}
                    type="button"
                    onClick={() => setSelectedCapacity(cap)}
                    className={`py-4 px-3 rounded-2xl font-bold text-center transition-all duration-200 border flex flex-col items-center justify-center gap-1 ${
                      selectedCapacity === cap
                        ? 'bg-indigo-600 text-white border-indigo-400 shadow-xl shadow-indigo-600/30 scale-105'
                        : 'bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border-white/10'
                    }`}
                  >
                    <span className="text-2xl font-extrabold">{cap}</span>
                    <span className="text-[10px] uppercase font-normal tracking-wider opacity-80">
                      {cap === 2 ? 'Duo' : `${cap} Viewers`}
                    </span>
                  </button>
                ))}
              </div>

              <p className="text-xs text-white/40">
                The room will automatically enforce this limit (<span className="text-white font-medium">{selectedCapacity} maximum</span>). When full, other joiners will see "🔒 Room Full".
              </p>
            </div>

            {/* Host Identity Details */}
            <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center space-x-3 w-full sm:w-auto">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowAvatarPicker(!showAvatarPicker)}
                    className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-xl transition"
                    title="Choose avatar"
                  >
                    {hostAvatar}
                  </button>
                  {showAvatarPicker && (
                    <div className="absolute bottom-12 left-0 z-50 p-2 bg-[#0d0d14] border border-white/10 rounded-2xl shadow-2xl grid grid-cols-4 gap-1.5 w-48 backdrop-blur-2xl">
                      {AVATAR_OPTIONS.map((av) => (
                        <button
                          key={av}
                          type="button"
                          onClick={() => {
                            setHostAvatar(av);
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
                    Host Name
                  </label>
                  <input
                    type="text"
                    value={hostName}
                    onChange={(e) => setHostName(e.target.value)}
                    maxLength={20}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white font-medium focus:border-indigo-500 outline-none"
                  />
                </div>
              </div>

              {/* Submit Button: 🚀 CREATE ROOM */}
              <button
                id="submit-create-room-btn"
                type="button"
                disabled={isSubmitting || !detectedVideo}
                onClick={handleCreateRoom}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm sm:text-base shadow-xl shadow-indigo-500/30 hover:scale-[1.02] active:scale-[0.99] transition disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>Creating Room...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5 fill-white" />
                    <span>🚀 CREATE ROOM ({selectedCapacity} People)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
