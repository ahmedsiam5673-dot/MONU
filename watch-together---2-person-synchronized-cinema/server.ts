import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', server: 'CinemaSync Duo', timestamp: Date.now() });
});

// In-memory data store for watch rooms (2, 3, 4, or 5 capacity)
interface Participant {
  id: string;
  name: string;
  avatar: string;
  isHost: boolean;
  online: boolean;
  joinedAt: number;
}

interface RoomState {
  roomId: string;
  videoUrl: string;
  videoTitle: string;
  thumbnail: string;
  description: string;
  duration: number;
  sourceName: string;
  currentTime: number;
  isPlaying: boolean;
  playbackRate: number;
  lastUpdated: number;
  maxCapacity: number;
  participants: Participant[];
  createdAt: number;
}

interface ChatMessage {
  id: string;
  roomId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
  reactionEmoji?: string;
}

const rooms = new Map<string, RoomState>();
const roomMessages = new Map<string, ChatMessage[]>();
const wsClients = new Map<WebSocket, { roomId: string; userId: string }>();

// Predefined demo presets for instant fallback / previews
const DEMO_METADATA_CATALOG: Record<string, Partial<RoomState>> = {
  'big-buck-bunny': {
    videoTitle: 'Big Buck Bunny (4K Open Cinema)',
    thumbnail: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80',
    description: 'Blender Foundation open movie classic rendered in crystal-clear quality.',
    duration: 596,
    sourceName: 'Blender Studio',
  },
  'tears-of-steel': {
    videoTitle: 'Tears of Steel (Sci-Fi Short)',
    thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&q=80',
    description: 'Sci-fi short film set in a dystopian future exploring VFX technology.',
    duration: 734,
    sourceName: 'Mango Open Movie',
  },
  'sintel': {
    videoTitle: 'Sintel (Fantasy Animation)',
    thumbnail: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&q=80',
    description: 'An epic tale of a lonely girl on a quest to rescue her beloved baby dragon.',
    duration: 888,
    sourceName: 'Durian Open Movie',
  },
  'elephants-dream': {
    videoTitle: "Elephants Dream (Surreal 3D)",
    thumbnail: 'https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?w=800&q=80',
    description: 'The world’s first open-source computer-animated film.',
    duration: 654,
    sourceName: 'Orange Open Movie',
  }
};

// URL Detection & Metadata extraction
function extractVideoInfo(rawUrl: string) {
  const cleanUrl = rawUrl.trim();
  let title = 'Cinematic Stream';
  let thumbnail = 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&q=80';
  let description = 'Synchronized high-definition video stream for 2 viewers.';
  let duration = 300;
  let sourceName = 'Direct Video Stream';
  let type = 'video/mp4';

  const lower = cleanUrl.toLowerCase();

  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    sourceName = 'YouTube';
    type = 'youtube';
    let videoId = '';
    if (lower.includes('youtu.be/')) {
      videoId = cleanUrl.split('youtu.be/')[1]?.split('?')[0] || '';
    } else {
      const urlObj = new URL(cleanUrl.startsWith('http') ? cleanUrl : `https://${cleanUrl}`);
      videoId = urlObj.searchParams.get('v') || '';
    }
    if (videoId) {
      thumbnail = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
      title = `YouTube Video (${videoId})`;
    } else {
      title = 'YouTube Stream';
    }
  } else if (lower.includes('vimeo.com')) {
    sourceName = 'Vimeo';
    type = 'vimeo';
    title = 'Vimeo Video Showcase';
    thumbnail = 'https://images.unsplash.com/photo-1518173946687-a4c8a383392e?w=800&q=80';
  } else if (lower.includes('m3u8')) {
    sourceName = 'HLS Live Stream';
    type = 'application/x-mpegURL';
    title = 'Live HLS Stream';
    thumbnail = 'https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=800&q=80';
  } else if (lower.includes('bunny')) {
    return {
      url: cleanUrl,
      title: DEMO_METADATA_CATALOG['big-buck-bunny'].videoTitle!,
      thumbnail: DEMO_METADATA_CATALOG['big-buck-bunny'].thumbnail!,
      description: DEMO_METADATA_CATALOG['big-buck-bunny'].description!,
      duration: DEMO_METADATA_CATALOG['big-buck-bunny'].duration!,
      sourceName: DEMO_METADATA_CATALOG['big-buck-bunny'].sourceName!,
      type: 'video/mp4',
    };
  } else if (lower.includes('tears') || lower.includes('steel')) {
    return {
      url: cleanUrl,
      title: DEMO_METADATA_CATALOG['tears-of-steel'].videoTitle!,
      thumbnail: DEMO_METADATA_CATALOG['tears-of-steel'].thumbnail!,
      description: DEMO_METADATA_CATALOG['tears-of-steel'].description!,
      duration: DEMO_METADATA_CATALOG['tears-of-steel'].duration!,
      sourceName: DEMO_METADATA_CATALOG['tears-of-steel'].sourceName!,
      type: 'video/mp4',
    };
  } else if (lower.includes('sintel')) {
    return {
      url: cleanUrl,
      title: DEMO_METADATA_CATALOG['sintel'].videoTitle!,
      thumbnail: DEMO_METADATA_CATALOG['sintel'].thumbnail!,
      description: DEMO_METADATA_CATALOG['sintel'].description!,
      duration: DEMO_METADATA_CATALOG['sintel'].duration!,
      sourceName: DEMO_METADATA_CATALOG['sintel'].sourceName!,
      type: 'video/mp4',
    };
  } else if (lower.includes('elephant')) {
    return {
      url: cleanUrl,
      title: DEMO_METADATA_CATALOG['elephants-dream'].videoTitle!,
      thumbnail: DEMO_METADATA_CATALOG['elephants-dream'].thumbnail!,
      description: DEMO_METADATA_CATALOG['elephants-dream'].description!,
      duration: DEMO_METADATA_CATALOG['elephants-dream'].duration!,
      sourceName: DEMO_METADATA_CATALOG['elephants-dream'].sourceName!,
      type: 'video/mp4',
    };
  } else {
    // Attempt filename extraction
    try {
      const parts = cleanUrl.split('/');
      const lastPart = parts[parts.length - 1]?.split('?')[0];
      if (lastPart && lastPart.length > 2) {
        const decoded = decodeURIComponent(lastPart).replace(/\.[a-zA-Z0-9]+$/, '').replace(/[-_]/g, ' ');
        if (decoded) {
          title = decoded.charAt(0).toUpperCase() + decoded.slice(1);
        }
      }
    } catch {
      // fallback
    }
  }

  return {
    url: cleanUrl,
    title,
    thumbnail,
    description,
    duration,
    sourceName,
    type,
  };
}

// REST API Endpoints

// 1. Detect Metadata
app.post('/api/metadata', (req, res) => {
  try {
    const { url } = req.body;
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'Valid URL is required' });
    }
    const detected = extractVideoInfo(url);
    res.json(detected);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to detect video' });
  }
});

// 2. Create Room
app.post('/api/rooms', (req, res) => {
  try {
    const { videoUrl, videoTitle, thumbnail, description, duration, sourceName, hostName, hostAvatar, maxCapacity } = req.body;
    
    // Generate unique 6-character room code (e.g. "K9F2Q1")
    const generateRoomId = () => {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let id = '';
      for (let i = 0; i < 6; i++) {
        id += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return id;
    };

    let roomId = generateRoomId();
    while (rooms.has(roomId)) {
      roomId = generateRoomId();
    }

    const capacity = Number(maxCapacity) >= 2 && Number(maxCapacity) <= 5 ? Number(maxCapacity) : 2;

    const hostId = 'user_' + Math.random().toString(36).substring(2, 9);
    const hostUser: Participant = {
      id: hostId,
      name: hostName || 'Host Watcher',
      avatar: hostAvatar || '🎬',
      isHost: true,
      online: true,
      joinedAt: Date.now(),
    };

    const newRoom: RoomState = {
      roomId,
      videoUrl: videoUrl || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      videoTitle: videoTitle || 'Big Buck Bunny (4K Open Cinema)',
      thumbnail: thumbnail || 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80',
      description: description || 'Blender Foundation open movie synchronized in real time.',
      duration: duration || 596,
      sourceName: sourceName || 'Direct Stream',
      currentTime: 0,
      isPlaying: false,
      playbackRate: 1,
      lastUpdated: Date.now(),
      maxCapacity: capacity,
      participants: [hostUser],
      createdAt: Date.now(),
    };

    rooms.set(roomId, newRoom);
    roomMessages.set(roomId, [
      {
        id: 'sys_' + Date.now(),
        roomId,
        userId: 'system',
        userName: 'CinemaSync',
        userAvatar: '⚡',
        text: `${hostUser.name} created watch room ${roomId} (Capacity: ${capacity} viewers). Share the invite link to begin!`,
        timestamp: Date.now(),
        isSystem: true,
      }
    ]);

    res.json({
      room: newRoom,
      currentUserId: hostId,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to create room' });
  }
});

// 3. Get Room Info & Check Availability (Dynamic capacity limit)
app.get('/api/rooms/:roomId', (req, res) => {
  const roomId = req.params.roomId.toUpperCase();
  const room = rooms.get(roomId);

  if (!room) {
    return res.status(404).json({ error: `Room ${roomId} was not found or has expired.` });
  }

  const capacity = room.maxCapacity || 2;
  const activeOnlineParticipants = room.participants.filter(p => p.online);
  const isFull = activeOnlineParticipants.length >= capacity;

  res.json({
    room,
    participantCount: activeOnlineParticipants.length,
    maxCapacity: capacity,
    isFull,
    messages: roomMessages.get(roomId) || [],
  });
});

// 4. Update Video in Room
app.put('/api/rooms/:roomId/video', (req, res) => {
  const roomId = req.params.roomId.toUpperCase();
  const room = rooms.get(roomId);

  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  const { videoUrl, videoTitle, thumbnail, description, duration, sourceName } = req.body;
  if (videoUrl) room.videoUrl = videoUrl;
  if (videoTitle) room.videoTitle = videoTitle;
  if (thumbnail) room.thumbnail = thumbnail;
  if (description !== undefined) room.description = description;
  if (duration !== undefined) room.duration = duration;
  if (sourceName) room.sourceName = sourceName;
  room.currentTime = 0;
  room.isPlaying = false;
  room.lastUpdated = Date.now();

  // Broadcast update to all connected WebSocket clients in the room
  broadcastToRoom(roomId, {
    type: 'ROOM_STATE_UPDATE',
    room,
  });

  res.json({ room });
});

// HTTP Server & WebSocket Server
const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

function broadcastToRoom(roomId: string, message: any, excludeWs?: WebSocket) {
  const payload = JSON.stringify(message);
  for (const [clientWs, clientMeta] of wsClients.entries()) {
    if (clientMeta.roomId === roomId && clientWs !== excludeWs && clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(payload);
    }
  }
}

wss.on('connection', (ws) => {
  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString());
      const { type, roomId, userId, userName, userAvatar, payload } = msg;

      if (!roomId) return;
      const upperRoomId = roomId.toUpperCase();
      const room = rooms.get(upperRoomId);

      switch (type) {
        case 'JOIN_ROOM': {
          if (!room) {
            ws.send(JSON.stringify({ type: 'ERROR', message: 'Room does not exist' }));
            return;
          }

          // Check online participants against dynamic capacity
          const capacity = room.maxCapacity || 2;
          const existingParticipant = room.participants.find(p => p.id === userId);
          const activeOnline = room.participants.filter(p => p.online && p.id !== userId);

          if (!existingParticipant && activeOnline.length >= capacity) {
            ws.send(JSON.stringify({ type: 'ROOM_FULL', roomId: upperRoomId, maxCapacity: capacity }));
            return;
          }

          wsClients.set(ws, { roomId: upperRoomId, userId });

          if (existingParticipant) {
            existingParticipant.online = true;
            if (userName) existingParticipant.name = userName;
            if (userAvatar) existingParticipant.avatar = userAvatar;
          } else {
            const newParticipant: Participant = {
              id: userId,
              name: userName || `Watcher ${room.participants.length + 1}`,
              avatar: userAvatar || (room.participants.length === 0 ? '🎬' : '🍿'),
              isHost: room.participants.length === 0,
              online: true,
              joinedAt: Date.now(),
            };
            room.participants.push(newParticipant);

            // Add system join message
            const sysMsg: ChatMessage = {
              id: 'sys_' + Date.now(),
              roomId: upperRoomId,
              userId: 'system',
              userName: 'CinemaSync',
              userAvatar: '👋',
              text: `${newParticipant.name} joined the watch room!`,
              timestamp: Date.now(),
              isSystem: true,
            };
            const currentMsgs = roomMessages.get(upperRoomId) || [];
            currentMsgs.push(sysMsg);
            roomMessages.set(upperRoomId, currentMsgs);

            broadcastToRoom(upperRoomId, {
              type: 'NEW_CHAT_MESSAGE',
              message: sysMsg,
            });
          }

          // Send current state to newly joined user
          ws.send(JSON.stringify({
            type: 'INIT_ROOM_STATE',
            room,
            messages: roomMessages.get(upperRoomId) || [],
          }));

          // Notify everyone in room of updated participant list
          broadcastToRoom(upperRoomId, {
            type: 'PARTICIPANTS_UPDATE',
            participants: room.participants,
          });
          break;
        }

        case 'SYNC_PLAY': {
          if (!room) return;
          room.isPlaying = true;
          room.currentTime = payload.currentTime ?? room.currentTime;
          room.playbackRate = payload.playbackRate ?? room.playbackRate;
          room.lastUpdated = Date.now();

          broadcastToRoom(upperRoomId, {
            type: 'SYNC_PLAY',
            currentTime: room.currentTime,
            playbackRate: room.playbackRate,
            senderId: userId,
            senderName: userName,
          }, ws);
          break;
        }

        case 'SYNC_PAUSE': {
          if (!room) return;
          room.isPlaying = false;
          room.currentTime = payload.currentTime ?? room.currentTime;
          room.lastUpdated = Date.now();

          broadcastToRoom(upperRoomId, {
            type: 'SYNC_PAUSE',
            currentTime: room.currentTime,
            senderId: userId,
            senderName: userName,
          }, ws);
          break;
        }

        case 'SYNC_SEEK': {
          if (!room) return;
          room.currentTime = payload.currentTime;
          room.lastUpdated = Date.now();

          broadcastToRoom(upperRoomId, {
            type: 'SYNC_SEEK',
            currentTime: room.currentTime,
            senderId: userId,
            senderName: userName,
          }, ws);
          break;
        }

        case 'SYNC_RATE': {
          if (!room) return;
          room.playbackRate = payload.playbackRate;
          room.lastUpdated = Date.now();

          broadcastToRoom(upperRoomId, {
            type: 'SYNC_RATE',
            playbackRate: room.playbackRate,
            senderId: userId,
            senderName: userName,
          }, ws);
          break;
        }

        case 'SEND_CHAT': {
          if (!room) return;
          const chatMsg: ChatMessage = {
            id: 'msg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
            roomId: upperRoomId,
            userId,
            userName: userName || 'Viewer',
            userAvatar: userAvatar || '🍿',
            text: payload.text,
            timestamp: Date.now(),
            reactionEmoji: payload.reactionEmoji,
          };

          const currentMsgs = roomMessages.get(upperRoomId) || [];
          currentMsgs.push(chatMsg);
          if (currentMsgs.length > 200) currentMsgs.shift();
          roomMessages.set(upperRoomId, currentMsgs);

          // Broadcast to everyone including sender for confirmation
          const chatPayload = JSON.stringify({
            type: 'NEW_CHAT_MESSAGE',
            message: chatMsg,
          });
          for (const [clientWs, clientMeta] of wsClients.entries()) {
            if (clientMeta.roomId === upperRoomId && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(chatPayload);
            }
          }
          break;
        }

        case 'SEND_REACTION': {
          broadcastToRoom(upperRoomId, {
            type: 'EMOJI_REACTION',
            emoji: payload.emoji,
            senderName: userName || 'Friend',
            id: 'react_' + Date.now() + '_' + Math.random(),
          });
          break;
        }

        case 'PING': {
          ws.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
          break;
        }
      }
    } catch (e) {
      console.error('WebSocket message processing error:', e);
    }
  });

  ws.on('close', () => {
    const meta = wsClients.get(ws);
    if (meta) {
      const { roomId, userId } = meta;
      const room = rooms.get(roomId);
      if (room) {
        const participant = room.participants.find(p => p.id === userId);
        if (participant) {
          participant.online = false;
        }
        broadcastToRoom(roomId, {
          type: 'PARTICIPANTS_UPDATE',
          participants: room.participants,
        });
      }
      wsClients.delete(ws);
    }
  });
});

// Configure Vite integration for development or production build
async function startServer() {
  const distPath = path.join(process.cwd(), 'dist');
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(port, '0.0.0.0', () => {
    console.log(`🎬 CinemaSync Duo Server running at http://0.0.0.0:${port}`);
  });
}

startServer();
