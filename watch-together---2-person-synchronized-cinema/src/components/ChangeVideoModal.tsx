import React, { useState } from 'react';
import { Film, X, CheckCircle2, Play, RefreshCw } from 'lucide-react';
import { VideoMetadataResponse } from '../types';
import { DEMO_PRESETS } from '../utils/helpers';
import { detectVideoMetadata } from '../services/api';

interface ChangeVideoModalProps {
  onClose: () => void;
  onSelectNewVideo: (metadata: VideoMetadataResponse) => void;
}

export const ChangeVideoModal: React.FC<ChangeVideoModalProps> = ({ onClose, onSelectNewVideo }) => {
  const [urlInput, setUrlInput] = useState('');
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectedVideo, setDetectedVideo] = useState<VideoMetadataResponse | null>(null);

  const handleDetect = async (url: string) => {
    if (!url.trim()) return;
    setIsDetecting(true);
    try {
      const data = await detectVideoMetadata(url.trim());
      setDetectedVideo(data);
    } catch {
      setDetectedVideo({
        url: url.trim(),
        title: 'Selected Video Stream',
        thumbnail: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&q=80',
        description: 'Synchronized stream updated for both participants.',
        duration: 480,
        sourceName: 'Custom Video',
        type: 'video/mp4',
      });
    } finally {
      setIsDetecting(false);
    }
  };

  const handleSelectPreset = (preset: typeof DEMO_PRESETS[0]) => {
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

  const handleConfirm = () => {
    if (detectedVideo) {
      onSelectNewVideo(detectedVideo);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="max-w-lg w-full bg-[#0a0a12]/95 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 sm:p-7 space-y-5 shadow-2xl shadow-black/90">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center space-x-2">
            <Film className="w-5 h-5 text-indigo-400" />
            <h3 className="text-base font-medium text-white">Change Room Movie / Video</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/50 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Input */}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-white/70">
            Paste New Video URL
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                if (detectedVideo) setDetectedVideo(null);
              }}
              onKeyDown={(e) => e.key === 'Enter' && handleDetect(urlInput)}
              placeholder="Paste MP4, YouTube, Vimeo, or video stream link..."
              className="flex-1 px-3.5 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-white/30 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 outline-none"
            />
            <button
              type="button"
              disabled={isDetecting || !urlInput.trim()}
              onClick={() => handleDetect(urlInput)}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 text-white text-xs font-medium rounded-xl transition flex items-center gap-1.5 shadow-md shadow-indigo-500/20"
            >
              {isDetecting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : 'Detect'}
            </button>
          </div>
        </div>

        {/* Presets */}
        <div className="space-y-2">
          <span className="text-[11px] font-semibold text-white/40 uppercase tracking-wider">Quick Samples:</span>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_PRESETS.slice(0, 2).map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-left text-xs text-white/80 hover:text-white transition truncate"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Detected Preview */}
        {detectedVideo && (
          <div className="p-3.5 rounded-2xl bg-white/5 border border-indigo-500/30 flex gap-3 items-center">
            <img
              src={detectedVideo.thumbnail}
              alt={detectedVideo.title}
              className="w-20 aspect-video rounded-xl object-cover bg-black shrink-0 border border-white/10"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-white truncate">{detectedVideo.title}</p>
              <p className="text-[10px] text-white/40 line-clamp-1">{detectedVideo.sourceName}</p>
            </div>
            <div className="text-emerald-400 pr-1">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex justify-end space-x-2 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-white/60 hover:text-white hover:bg-white/5 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!detectedVideo}
            onClick={handleConfirm}
            className="px-5 py-2 rounded-xl text-xs font-medium bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 text-white transition flex items-center gap-1.5 shadow-lg shadow-indigo-500/25"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>Apply to Both Viewers</span>
          </button>
        </div>
      </div>
    </div>
  );
};
