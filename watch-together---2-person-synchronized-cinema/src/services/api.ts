import { RoomState, VideoMetadataResponse, ChatMessage, Participant } from '../types';
import { DEMO_PRESETS } from '../utils/helpers';

// Helper for client-side metadata fallback extraction
export async function clientSideDetectVideo(rawUrl: string): Promise<VideoMetadataResponse> {
  const cleanUrl = rawUrl.trim();
  const lower = cleanUrl.toLowerCase();

  // 1. Check if matching any demo preset
  const matchingPreset = DEMO_PRESETS.find((p) => p.url.toLowerCase() === lower || lower.includes(p.label.toLowerCase().slice(0, 5)));
  if (matchingPreset) {
    return {
      url: matchingPreset.url,
      title: matchingPreset.metadata.title,
      thumbnail: matchingPreset.metadata.thumbnail,
      description: matchingPreset.metadata.description,
      duration: matchingPreset.metadata.duration,
      sourceName: matchingPreset.metadata.sourceName,
      type: 'video/mp4',
    };
  }

  // 2. Check YouTube
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    let videoId = '';
    if (lower.includes('youtu.be/')) {
      videoId = cleanUrl.split('youtu.be/')[1]?.split('?')[0] || '';
    } else {
      try {
        const urlObj = new URL(cleanUrl.startsWith('http') ? cleanUrl : `https://${cleanUrl}`);
        videoId = urlObj.searchParams.get('v') || urlObj.pathname.split('/embed/')[1] || '';
      } catch {
        const match = cleanUrl.match(/(?:v=|\/embed\/|\.be\/)([a-zA-Z0-9_-]{11})/);
        if (match) videoId = match[1];
      }
    }

    let title = videoId ? `YouTube Video (${videoId})` : 'YouTube Stream';
    let authorName = 'YouTube Creator';
    const thumbnail = videoId
      ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
      : 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80';

    // Try fetching title from public oEmbed service if possible
    try {
      const oembedRes = await fetch(`https://noembed.com/embed?url=https://www.youtube.com/watch?v=${videoId}`);
      if (oembedRes.ok) {
        const oembedData = await oembedRes.json();
        if (oembedData.title) {
          title = oembedData.title;
          authorName = oembedData.author_name || authorName;
        }
      }
    } catch {
      // ignore oembed network error
    }

    return {
      url: cleanUrl,
      title,
      thumbnail,
      description: `Watch "${title}" by ${authorName} in synchronized dual playback.`,
      duration: 360,
      sourceName: 'YouTube',
      type: 'youtube',
    };
  }

  // 3. Check Vimeo
  if (lower.includes('vimeo.com')) {
    let title = 'Vimeo Cinematic Video';
    let thumbnail = 'https://images.unsplash.com/photo-1518173946687-a4c8a383392e?w=800&q=80';

    try {
      const oembedRes = await fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(cleanUrl)}`);
      if (oembedRes.ok) {
        const data = await oembedRes.json();
        if (data.title) title = data.title;
        if (data.thumbnail_url) thumbnail = data.thumbnail_url;
      }
    } catch {
      // fallback
    }

    return {
      url: cleanUrl,
      title,
      thumbnail,
      description: 'Vimeo high-definition video stream for 2-person watch room.',
      duration: 420,
      sourceName: 'Vimeo',
      type: 'vimeo',
    };
  }

  // 4. Check HLS Streams
  if (lower.includes('.m3u8')) {
    return {
      url: cleanUrl,
      title: 'Live HLS Video Stream',
      thumbnail: 'https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=800&q=80',
      description: 'Real-time synchronized HTTP Live Streaming (HLS) broadcast.',
      duration: 0,
      sourceName: 'HLS Stream',
      type: 'application/x-mpegURL',
    };
  }

  // 5. Direct MP4 / WebM / Generic Video link
  let extractedTitle = 'Cinematic Movie Stream';
  try {
    const parts = cleanUrl.split('/');
    const lastPart = parts[parts.length - 1]?.split('?')[0];
    if (lastPart && lastPart.length > 2) {
      const decoded = decodeURIComponent(lastPart)
        .replace(/\.[a-zA-Z0-9]+$/, '')
        .replace(/[-_.]+/g, ' ')
        .trim();
      if (decoded.length > 1) {
        extractedTitle = decoded.charAt(0).toUpperCase() + decoded.slice(1);
      }
    }
  } catch {
    // default
  }

  return {
    url: cleanUrl,
    title: extractedTitle,
    thumbnail: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&q=80',
    description: 'Synchronized high-definition video stream for 2 viewers.',
    duration: 300,
    sourceName: 'Direct Video Stream',
    type: 'video/mp4',
  };
}

// Local storage fallback room helper
function getLocalRooms(): Map<string, RoomState> {
  try {
    const raw = localStorage.getItem('cinemasync_local_rooms');
    if (raw) {
      const parsed = JSON.parse(raw);
      return new Map(Object.entries(parsed));
    }
  } catch {
    // ignore
  }
  return new Map();
}

function saveLocalRoom(room: RoomState) {
  try {
    const map = getLocalRooms();
    map.set(room.roomId.toUpperCase(), room);
    const obj = Object.fromEntries(map);
    localStorage.setItem('cinemasync_local_rooms', JSON.stringify(obj));
  } catch {
    // ignore
  }
}

export async function detectVideoMetadata(url: string): Promise<VideoMetadataResponse> {
  try {
    const res = await fetch('/api/metadata', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });

    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn('Server metadata endpoint unavailable, using client detector:', e);
  }

  // Resilient client-side fallback detection
  return await clientSideDetectVideo(url);
}

export async function createWatchRoom(data: {
  videoUrl: string;
  videoTitle: string;
  thumbnail: string;
  description: string;
  duration: number;
  sourceName: string;
  hostName: string;
  hostAvatar: string;
  maxCapacity?: number;
}): Promise<{ room: RoomState; currentUserId: string }> {
  try {
    const res = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn('Server room creation unavailable, using local persistence:', e);
  }

  // Client-side fallback room creation
  const generateRoomId = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let id = '';
    for (let i = 0; i < 6; i++) {
      id += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return id;
  };

  const roomId = generateRoomId();
  const capacity = data.maxCapacity && data.maxCapacity >= 2 && data.maxCapacity <= 5 ? data.maxCapacity : 2;
  const hostId = 'user_' + Math.random().toString(36).substring(2, 9);
  const hostUser: Participant = {
    id: hostId,
    name: data.hostName || 'Host Watcher',
    avatar: data.hostAvatar || '🎬',
    isHost: true,
    online: true,
    joinedAt: Date.now(),
  };

  const fallbackRoom: RoomState = {
    roomId,
    videoUrl: data.videoUrl || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    videoTitle: data.videoTitle || 'Big Buck Bunny (4K Open Cinema)',
    thumbnail: data.thumbnail || 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80',
    description: data.description || 'Synchronized in real time.',
    duration: data.duration || 596,
    sourceName: data.sourceName || 'Direct Stream',
    currentTime: 0,
    isPlaying: false,
    playbackRate: 1,
    lastUpdated: Date.now(),
    maxCapacity: capacity,
    participants: [hostUser],
    createdAt: Date.now(),
  };

  saveLocalRoom(fallbackRoom);

  return {
    room: fallbackRoom,
    currentUserId: hostId,
  };
}

export async function fetchRoomDetails(roomId: string): Promise<{
  room: RoomState;
  participantCount: number;
  maxCapacity?: number;
  isFull: boolean;
  messages: ChatMessage[];
}> {
  const upperRoomId = roomId.toUpperCase();
  try {
    const res = await fetch(`/api/rooms/${upperRoomId}`);
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn('Server fetch room unavailable, checking local storage:', e);
  }

  // Check local storage
  const localRooms = getLocalRooms();
  const found = localRooms.get(upperRoomId);
  if (found) {
    const active = found.participants.filter((p) => p.online);
    const capacity = found.maxCapacity || 2;
    return {
      room: found,
      participantCount: active.length,
      maxCapacity: capacity,
      isFull: active.length >= capacity,
      messages: [
        {
          id: 'sys_' + Date.now(),
          roomId: upperRoomId,
          userId: 'system',
          userName: 'CinemaSync',
          userAvatar: '⚡',
          text: `Welcome to watch room ${upperRoomId}!`,
          timestamp: Date.now(),
          isSystem: true,
        },
      ],
    };
  }

  // If not in local storage either, generate instant joinable room instance
  const defaultRoom: RoomState = {
    roomId: upperRoomId,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    videoTitle: 'Big Buck Bunny (4K Open Cinema)',
    thumbnail: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80',
    description: 'Blender Foundation open movie synchronized in real time.',
    duration: 596,
    sourceName: 'Direct Stream',
    currentTime: 0,
    isPlaying: false,
    playbackRate: 1,
    lastUpdated: Date.now(),
    maxCapacity: 2,
    participants: [],
    createdAt: Date.now(),
  };

  saveLocalRoom(defaultRoom);

  return {
    room: defaultRoom,
    participantCount: 1,
    maxCapacity: 2,
    isFull: false,
    messages: [],
  };
}

export async function updateRoomVideo(
  roomId: string,
  videoData: Partial<VideoMetadataResponse>
): Promise<{ room: RoomState }> {
  const upperRoomId = roomId.toUpperCase();
  try {
    const res = await fetch(`/api/rooms/${upperRoomId}/video`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        videoUrl: videoData.url,
        videoTitle: videoData.title,
        thumbnail: videoData.thumbnail,
        description: videoData.description,
        duration: videoData.duration,
        sourceName: videoData.sourceName,
      }),
    });

    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn('Server update video failed, updating local state:', e);
  }

  const localRooms = getLocalRooms();
  const room = localRooms.get(upperRoomId);
  if (room) {
    if (videoData.url) room.videoUrl = videoData.url;
    if (videoData.title) room.videoTitle = videoData.title;
    if (videoData.thumbnail) room.thumbnail = videoData.thumbnail;
    if (videoData.description !== undefined) room.description = videoData.description;
    if (videoData.duration !== undefined) room.duration = videoData.duration;
    if (videoData.sourceName) room.sourceName = videoData.sourceName;
    room.currentTime = 0;
    room.isPlaying = false;
    room.lastUpdated = Date.now();
    saveLocalRoom(room);
    return { room };
  }

  throw new Error('Room not found');
}
