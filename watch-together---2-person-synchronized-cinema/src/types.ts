export interface Participant {
  id: string;
  name: string;
  avatar: string;
  isHost: boolean;
  online: boolean;
  joinedAt: number;
}

export interface RoomState {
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
  maxCapacity: number; // 2, 3, 4, or 5
  participants: Participant[];
  createdAt: number;
}

export interface ChatMessage {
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

export interface FloatingReaction {
  id: string;
  emoji: string;
  senderName: string;
  xPercent: number;
}

export interface VideoMetadataResponse {
  url: string;
  title: string;
  thumbnail: string;
  description: string;
  duration: number;
  sourceName: string;
  type: string;
}

export interface DemoPreset {
  label: string;
  tag: string;
  url: string;
  metadata: {
    title: string;
    thumbnail: string;
    description: string;
    duration: number;
    sourceName: string;
  };
}

