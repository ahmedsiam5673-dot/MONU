import React, { useRef, useState, useEffect } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Tv,
  RotateCcw,
  RotateCw,
  Gauge,
} from 'lucide-react';
import { formatTime } from '../utils/helpers';
import { FloatingReaction } from '../types';

interface VideoPlayerProps {
  videoUrl: string;
  videoTitle: string;
  thumbnail: string;
  isPlaying: boolean;
  currentTime: number;
  playbackRate: number;
  onPlay: (time: number) => void;
  onPause: (time: number) => void;
  onSeek: (time: number) => void;
  onPlaybackRateChange: (rate: number) => void;
  syncStatusBanner: string | null;
  floatingReactions: FloatingReaction[];
  isCinemaLightsOn: boolean;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  videoUrl,
  videoTitle,
  thumbnail,
  isPlaying,
  currentTime,
  playbackRate,
  onPlay,
  onPause,
  onSeek,
  onPlaybackRateChange,
  syncStatusBanner,
  floatingReactions,
  isCinemaLightsOn,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [duration, setDuration] = useState(0);
  const [localCurrentTime, setLocalCurrentTime] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [bufferedPercent, setBufferedPercent] = useState(0);

  // Hover Seekbar preview state
  const [hoverSeekTime, setHoverSeekTime] = useState<number | null>(null);
  const [hoverSeekPosition, setHoverSeekPosition] = useState(0);

  const controlsTimeoutRef = useRef<any>(null);
  const isInternalSeeking = useRef(false);

  // Sync external isPlaying state to DOM video
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying && video.paused) {
      video.play().catch(() => {
        // Autoplay policy fallback: mute if blocked
        video.muted = true;
        setIsMuted(true);
        video.play().catch(console.warn);
      });
    } else if (!isPlaying && !video.paused) {
      video.pause();
    }
  }, [isPlaying]);

  // Sync external currentTime if drift exceeds 1.25s
  useEffect(() => {
    const video = videoRef.current;
    if (!video || isInternalSeeking.current) return;

    const drift = Math.abs(video.currentTime - currentTime);
    if (drift > 1.25) {
      video.currentTime = currentTime;
      setLocalCurrentTime(currentTime);
    }
  }, [currentTime]);

  // Sync external playbackRate
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.playbackRate !== playbackRate) {
      video.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Fullscreen change listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    if (isPlaying) {
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3500);
    }
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current || isInternalSeeking.current) return;
    setLocalCurrentTime(videoRef.current.currentTime);

    // Calculate buffered percentage
    if (videoRef.current.buffered.length > 0 && duration > 0) {
      const bufferedEnd = videoRef.current.buffered.end(videoRef.current.buffered.length - 1);
      setBufferedPercent((bufferedEnd / duration) * 100);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration || 0);
      videoRef.current.playbackRate = playbackRate;
    }
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      onPause(videoRef.current.currentTime);
    } else {
      onPlay(videoRef.current.currentTime);
    }
  };

  const handleSeekbarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoRef.current || duration === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const targetTime = ratio * duration;

    isInternalSeeking.current = true;
    videoRef.current.currentTime = targetTime;
    setLocalCurrentTime(targetTime);
    onSeek(targetTime);

    setTimeout(() => {
      isInternalSeeking.current = false;
    }, 200);
  };

  const handleSeekbarMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (duration === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    setHoverSeekTime(ratio * duration);
    setHoverSeekPosition(ratio * 100);
  };

  const handleSkip = (seconds: number) => {
    if (!videoRef.current) return;
    const newTime = Math.max(0, Math.min(duration, videoRef.current.currentTime + seconds));
    videoRef.current.currentTime = newTime;
    setLocalCurrentTime(newTime);
    onSeek(newTime);
  };

  const handleVolumeChange = (newVolume: number) => {
    setVolume(newVolume);
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      if (newVolume === 0) {
        videoRef.current.muted = true;
        setIsMuted(true);
      } else {
        videoRef.current.muted = false;
        setIsMuted(false);
      }
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    videoRef.current.muted = nextMuted;
    if (!nextMuted && volume === 0) {
      setVolume(0.5);
      videoRef.current.volume = 0.5;
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(console.warn);
    } else {
      document.exitFullscreen().catch(console.warn);
    }
  };

  const togglePiP = async () => {
    if (!videoRef.current) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await videoRef.current.requestPictureInPicture();
      }
    } catch (e) {
      console.warn('PiP error', e);
    }
  };

  const handleRateChange = (rate: number) => {
    onPlaybackRateChange(rate);
  };

  const progressPercent = duration > 0 ? (localCurrentTime / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      id="video-player-container"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      className={`group relative w-full aspect-video rounded-3xl overflow-hidden bg-black border border-white/10 shadow-2xl transition-all select-none ${
        isCinemaLightsOn ? 'ring-2 ring-indigo-500/40 shadow-indigo-500/30' : ''
      }`}
    >
      {/* Synchronized Status Toast */}
      {syncStatusBanner && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-full bg-black/80 border border-indigo-500/40 text-indigo-300 text-xs font-medium backdrop-blur-xl shadow-lg animate-in fade-in slide-in-from-top-2 duration-200">
          {syncStatusBanner}
        </div>
      )}

      {/* Floating Animated Emojis */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-30">
        {floatingReactions.map((react) => (
          <div
            key={react.id}
            style={{ left: `${react.xPercent}%`, bottom: '25%' }}
            className="absolute animate-float-reaction flex flex-col items-center pointer-events-none"
          >
            <span className="text-4xl sm:text-5xl filter drop-shadow-md">{react.emoji}</span>
            <span className="text-[10px] font-bold text-white/90 bg-black/60 px-2 py-0.5 rounded-full mt-1 border border-white/10 backdrop-blur-sm">
              {react.senderName}
            </span>
          </div>
        ))}
      </div>

      {/* Embed vs HTML5 Video Player */}
      {videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be') || videoUrl.includes('vimeo.com') ? (
        <div className="w-full h-full relative bg-black flex items-center justify-center">
          {videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be') ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${
                videoUrl.includes('youtu.be/')
                  ? videoUrl.split('youtu.be/')[1]?.split('?')[0]
                  : videoUrl.split('v=')[1]?.split('&')[0] || videoUrl.split('/embed/')[1]?.split('?')[0] || ''
              }?enablejsapi=1&autoplay=${isPlaying ? 1 : 0}&start=${Math.floor(currentTime)}`}
              title={videoTitle}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : (
            <iframe
              src={`https://player.vimeo.com/video/${videoUrl.split('/').pop()?.split('?')[0]}?autoplay=${isPlaying ? 1 : 0}`}
              title={videoTitle}
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          )}

          {/* Quick Synchronized Action Bar for Embeds */}
          <div className="absolute bottom-3 right-3 z-20 flex items-center gap-2 bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10 shadow-lg">
            <button
              onClick={() => (isPlaying ? onPause(localCurrentTime) : onPlay(localCurrentTime))}
              className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition shadow"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isPlaying ? 'Sync Pause' : 'Sync Play'}</span>
            </button>
            <button
              onClick={toggleFullscreen}
              className="p-1.5 rounded-lg hover:bg-white/10 text-white/80 transition"
              title="Fullscreen"
            >
              <Maximize className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* HTML5 Native / Direct Video Element */}
          <video
            ref={videoRef}
            id="html5-video-player"
            src={videoUrl}
            poster={thumbnail}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onWaiting={() => setIsBuffering(true)}
            onPlaying={() => setIsBuffering(false)}
            onCanPlay={() => setIsBuffering(false)}
            onClick={togglePlay}
            playsInline
            className="w-full h-full object-contain cursor-pointer"
          />

          {/* Buffering Indicator */}
          {isBuffering && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30 pointer-events-none z-10">
              <div className="w-12 h-12 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin"></div>
            </div>
          )}

          {/* Center Big Play Button when paused */}
          {!isPlaying && (
            <div
              onClick={togglePlay}
              className="absolute inset-0 flex items-center justify-center bg-black/40 cursor-pointer z-10 transition-opacity"
            >
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white text-black hover:scale-105 flex items-center justify-center shadow-2xl shadow-white/30 transition-transform duration-200">
                <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-1" />
              </div>
            </div>
          )}

          {/* Bottom Sleek Overlay Controls */}
          <div
            className={`absolute bottom-0 left-0 right-0 z-20 p-4 sm:p-6 bg-gradient-to-t from-black/95 via-black/70 to-transparent transition-opacity duration-300 ${
              showControls || !isPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            {/* Seekbar Container */}
            <div className="relative mb-3">
              <div
                onMouseMove={handleSeekbarMouseMove}
                onMouseLeave={() => setHoverSeekTime(null)}
                onClick={handleSeekbarClick}
                className="group/seek relative w-full h-2 hover:h-3.5 bg-white/10 rounded-full cursor-pointer transition-all duration-150 mb-3"
              >
                {/* Buffered Progress */}
                <div
                  style={{ width: `${bufferedPercent}%` }}
                  className="absolute left-0 top-0 bottom-0 bg-white/15 rounded-full transition-all duration-200"
                />

                {/* Current Playhead Progress with Indigo Glow */}
                <div
                  style={{ width: `${progressPercent}%` }}
                  className="absolute left-0 top-0 bottom-0 bg-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.8)] rounded-full"
                >
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-md group-hover/seek:scale-125 transition-transform" />
                </div>

                {/* Hover Timestamp Preview Tooltip */}
                {hoverSeekTime !== null && (
                  <div
                    style={{ left: `${hoverSeekPosition}%` }}
                    className="absolute -top-8 -translate-x-1/2 px-2 py-0.5 rounded bg-black/90 border border-white/20 text-white text-[11px] font-mono shadow-lg pointer-events-none"
                  >
                    {formatTime(hoverSeekTime)}
                  </div>
                )}
              </div>

              {/* Controls Bar Row */}
              <div className="flex items-center justify-between">
                {/* Left Controls: Play, Skip, Volume, Timestamp */}
                <div className="flex items-center space-x-2 sm:space-x-3">
                  <button
                    id="control-play-pause-btn"
                    onClick={togglePlay}
                    className="p-2 sm:p-2.5 rounded-xl bg-white text-black hover:scale-105 transition shadow-lg"
                  >
                    {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                  </button>

                  <button
                    id="control-skip-back-btn"
                    onClick={() => handleSkip(-10)}
                    className="p-1.5 sm:p-2 rounded-lg hover:bg-white/10 text-white/70 hover:text-white transition"
                    title="Rewind 10s"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    id="control-skip-forward-btn"
                    onClick={() => handleSkip(10)}
                    className="p-1.5 sm:p-2 rounded-lg hover:bg-white/10 text-white/70 hover:text-white transition"
                    title="Skip 10s"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>

                  {/* Volume Slider */}
                  <div className="flex items-center space-x-1.5">
                    <button
                      id="control-volume-btn"
                      onClick={toggleMute}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-white/70 hover:text-white transition"
                    >
                      {isMuted || volume === 0 ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                    <input
                      id="volume-slider"
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={isMuted ? 0 : volume}
                      onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                      className="w-16 sm:w-20 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                    />
                  </div>

                  {/* Current / Duration Time */}
                  <div className="text-white/60 font-mono text-xs hidden sm:block">
                    <span className="text-white font-medium">{formatTime(localCurrentTime)}</span>
                    <span className="text-white/30 mx-1">/</span>
                    <span>{formatTime(duration)}</span>
                  </div>
                </div>

                {/* Right Controls: Sync badge, Speed selector, PiP, Fullscreen */}
                <div className="flex items-center space-x-2 sm:space-x-3">
                  {/* In Sync Indicator */}
                  <div className="hidden md:flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-emerald-400 text-[11px] font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span>2-Player Sync</span>
                  </div>

                  {/* Playback Speed Selector */}
                  <div className="relative group/speed">
                    <button
                      id="control-speed-btn"
                      className="flex items-center space-x-1 px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-white/80 hover:text-white border border-white/10 text-xs font-mono transition"
                    >
                      <Gauge className="w-3.5 h-3.5 text-indigo-400" />
                      <span>{playbackRate}x</span>
                    </button>
                    <div className="absolute bottom-full right-0 mb-2 hidden group-hover/speed:grid grid-cols-1 bg-[#0d0d14] border border-white/10 rounded-xl p-1 shadow-2xl z-50 text-xs font-mono w-20 backdrop-blur-xl">
                      {[0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map((rate) => (
                        <button
                          key={rate}
                          onClick={() => handleRateChange(rate)}
                          className={`px-2 py-1 rounded text-left transition ${
                            playbackRate === rate ? 'bg-indigo-600 text-white font-bold' : 'hover:bg-white/10 text-white/80'
                          }`}
                        >
                          {rate}x
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* PiP */}
                  <button
                    id="control-pip-btn"
                    onClick={togglePiP}
                    className="p-1.5 sm:p-2 rounded-lg hover:bg-white/10 text-white/70 hover:text-white transition hidden sm:block"
                    title="Picture in Picture"
                  >
                    <Tv className="w-4 h-4" />
                  </button>

                  {/* Fullscreen */}
                  <button
                    id="control-fullscreen-btn"
                    onClick={toggleFullscreen}
                    className="p-1.5 sm:p-2 rounded-lg hover:bg-white/10 text-white/70 hover:text-white transition"
                    title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                  >
                    {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
