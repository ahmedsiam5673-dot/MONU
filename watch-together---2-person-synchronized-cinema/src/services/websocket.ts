import { RoomState, Participant, ChatMessage } from '../types';

type MessageCallback = (msg: any) => void;

export class CinemaSyncSocket {
  private ws: WebSocket | null = null;
  private roomId: string;
  private userId: string;
  private userName: string;
  private userAvatar: string;
  private listeners: Set<MessageCallback> = new Set();
  private pingInterval: any = null;
  private isExplicitlyClosed = false;
  private broadcastChannel: BroadcastChannel | null = null;

  constructor(roomId: string, userId: string, userName: string, userAvatar: string) {
    this.roomId = roomId;
    this.userId = userId;
    this.userName = userName;
    this.userAvatar = userAvatar;
    this.initBroadcastChannel();
    this.connect();
  }

  private initBroadcastChannel() {
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        this.broadcastChannel = new BroadcastChannel(`cinemasync_room_${this.roomId.toUpperCase()}`);
        this.broadcastChannel.onmessage = (event) => {
          if (event.data && event.data.senderId !== this.userId) {
            this.dispatchMessage(event.data);
          }
        };
      }
    } catch (e) {
      console.warn('BroadcastChannel not supported', e);
    }
  }

  private dispatchMessage(data: any) {
    this.listeners.forEach((callback) => {
      try {
        callback(data);
      } catch (err) {
        console.error('Error in socket listener:', err);
      }
    });
  }

  private connect() {
    this.isExplicitlyClosed = false;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        // Send join packet
        this.send({
          type: 'JOIN_ROOM',
          roomId: this.roomId,
          userId: this.userId,
          userName: this.userName,
          userAvatar: this.userAvatar,
        });

        // Start ping heartbeat
        this.pingInterval = setInterval(() => {
          if (this.ws?.readyState === WebSocket.OPEN) {
            this.send({ type: 'PING' });
          } else {
            // Simulated heartbeat if fallback
            this.dispatchMessage({ type: 'PONG', timestamp: Date.now() });
          }
        }, 10000);
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.dispatchMessage(data);
        } catch (err) {
          console.error('Failed to parse WebSocket message', err);
        }
      };

      this.ws.onclose = () => {
        clearInterval(this.pingInterval);
        if (!this.isExplicitlyClosed) {
          // Reconnect with backoff
          setTimeout(() => this.connect(), 3000);
        }
      };

      this.ws.onerror = () => {
        // Graceful fallback - will use BroadcastChannel without crashing
      };
    } catch (err) {
      console.warn('WebSocket initial connection error (using broadcast fallback)', err);
    }
  }

  public subscribe(callback: MessageCallback) {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  public send(payload: any) {
    // Send to WebSocket
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }

    // Also broadcast to other browser tabs/windows
    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage({
          ...payload,
          senderId: this.userId,
          senderName: this.userName,
        });
      } catch {
        // ignore
      }
    }
  }

  public sendPlay(currentTime: number, playbackRate: number) {
    this.send({
      type: 'SYNC_PLAY',
      roomId: this.roomId,
      userId: this.userId,
      userName: this.userName,
      currentTime,
      playbackRate,
      payload: { currentTime, playbackRate },
    });
  }

  public sendPause(currentTime: number) {
    this.send({
      type: 'SYNC_PAUSE',
      roomId: this.roomId,
      userId: this.userId,
      userName: this.userName,
      currentTime,
      payload: { currentTime },
    });
  }

  public sendSeek(currentTime: number) {
    this.send({
      type: 'SYNC_SEEK',
      roomId: this.roomId,
      userId: this.userId,
      userName: this.userName,
      currentTime,
      payload: { currentTime },
    });
  }

  public sendPlaybackRate(playbackRate: number) {
    this.send({
      type: 'SYNC_RATE',
      roomId: this.roomId,
      userId: this.userId,
      userName: this.userName,
      playbackRate,
      payload: { playbackRate },
    });
  }

  public sendChatMessage(text: string, reactionEmoji?: string) {
    const chatMsg: ChatMessage = {
      id: 'msg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      roomId: this.roomId,
      userId: this.userId,
      userName: this.userName,
      userAvatar: this.userAvatar,
      text,
      timestamp: Date.now(),
      reactionEmoji,
    };

    // If WebSocket is open, server will broadcast back; if not, self-dispatch
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.dispatchMessage({
        type: 'NEW_CHAT_MESSAGE',
        message: chatMsg,
      });
    }

    this.send({
      type: 'SEND_CHAT',
      roomId: this.roomId,
      userId: this.userId,
      userName: this.userName,
      userAvatar: this.userAvatar,
      message: chatMsg,
      payload: { text, reactionEmoji },
    });
  }

  public sendReaction(emoji: string) {
    this.send({
      type: 'SEND_REACTION',
      roomId: this.roomId,
      userId: this.userId,
      userName: this.userName,
      emoji,
      payload: { emoji },
    });
  }

  public disconnect() {
    this.isExplicitlyClosed = true;
    clearInterval(this.pingInterval);
    if (this.ws) {
      this.ws.close();
    }
    if (this.broadcastChannel) {
      this.broadcastChannel.close();
    }
    this.listeners.clear();
  }
}
