import React, { useState, useEffect } from 'react';
import { RoomState, ChatMessage } from './types';
import { fetchRoomDetails } from './services/api';
import { Navbar } from './components/Navbar';
import { HomeScreen } from './components/HomeScreen';
import { CreateRoomScreen } from './components/CreateRoomScreen';
import { JoinRoomScreen } from './components/JoinRoomScreen';
import { WatchRoom } from './components/WatchRoom';
import { RoomFullModal } from './components/RoomFullModal';

type AppView = 'HOME' | 'CREATE' | 'JOIN';

export const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>('HOME');
  const [activeRoomState, setActiveRoomState] = useState<RoomState | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [initialMessages, setInitialMessages] = useState<ChatMessage[]>([]);
  const [participantCount, setParticipantCount] = useState(1);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'syncing' | 'disconnected'>('connected');
  const [ping, setPing] = useState(32);
  const [isCinemaLightsOn, setIsCinemaLightsOn] = useState(false);
  const [isRoomFullModalOpen, setIsRoomFullModalOpen] = useState(false);
  const [blockedRoomInfo, setBlockedRoomInfo] = useState<{ roomId: string; maxCapacity: number }>({ roomId: '', maxCapacity: 2 });

  // Check URL query parameters for invited ?room=XYZ
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const invitedRoomId = urlParams.get('room');

    if (invitedRoomId) {
      handleDirectUrlJoin(invitedRoomId);
    }
  }, []);

  const handleDirectUrlJoin = async (roomId: string) => {
    try {
      const data = await fetchRoomDetails(roomId);

      if (data.isFull) {
        setBlockedRoomInfo({
          roomId,
          maxCapacity: data.room.maxCapacity || 2,
        });
        setIsRoomFullModalOpen(true);
        return;
      }

      const generatedUserId = 'user_' + Math.random().toString(36).substring(2, 9);
      setCurrentUserId(generatedUserId);
      setActiveRoomState(data.room);
      setInitialMessages(data.messages || []);
      setParticipantCount(data.participantCount || 1);

      // Update URL to match without reload
      window.history.pushState({}, '', `/?room=${roomId}`);
    } catch (err) {
      console.warn('Failed to load invited room from URL:', err);
    }
  };

  const handleRoomCreated = (roomId: string, userId: string) => {
    setCurrentUserId(userId);
    handleDirectUrlJoin(roomId);
  };

  const handleJoinSuccess = (
    room: RoomState,
    messages: ChatMessage[],
    userId: string,
    count: number
  ) => {
    setCurrentUserId(userId);
    setActiveRoomState(room);
    setInitialMessages(messages);
    setParticipantCount(count);
    window.history.pushState({}, '', `/?room=${room.roomId}`);
  };

  const handleLeaveRoom = () => {
    setActiveRoomState(null);
    setCurrentUserId('');
    setCurrentView('HOME');
    window.history.pushState({}, '', '/');
  };

  const handleGoHome = () => {
    if (activeRoomState) {
      handleLeaveRoom();
    } else {
      setCurrentView('HOME');
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col selection:bg-indigo-500 selection:text-white">
      {/* Dynamic Ambient Glow Backdrop */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[700px] h-[500px] bg-indigo-900/20 rounded-full blur-[140px]"></div>
        <div className="absolute top-1/2 -right-40 w-[500px] h-[400px] bg-rose-900/10 rounded-full blur-[120px]"></div>
      </div>

      {/* Main Top Navigation */}
      <Navbar
        roomState={activeRoomState}
        participantCount={participantCount}
        connectionStatus={connectionStatus}
        ping={ping}
        isCinemaLightsOn={isCinemaLightsOn}
        onToggleCinemaLights={() => setIsCinemaLightsOn(!isCinemaLightsOn)}
        onLeaveRoom={handleLeaveRoom}
        onGoHome={handleGoHome}
      />

      {/* Main View Area */}
      <main className="flex-1">
        {activeRoomState ? (
          <WatchRoom
            initialRoom={activeRoomState}
            currentUserId={currentUserId}
            initialMessages={initialMessages}
            isCinemaLightsOn={isCinemaLightsOn}
            onLeaveRoom={handleLeaveRoom}
            onSetParticipantCount={setParticipantCount}
            onSetConnectionStatus={setConnectionStatus}
            onSetPing={setPing}
          />
        ) : currentView === 'CREATE' ? (
          <CreateRoomScreen
            onRoomCreated={handleRoomCreated}
            onBackToHome={() => setCurrentView('HOME')}
          />
        ) : currentView === 'JOIN' ? (
          <JoinRoomScreen
            onJoinSuccess={handleJoinSuccess}
            onBackToHome={() => setCurrentView('HOME')}
          />
        ) : (
          <HomeScreen
            onSelectCreateRoom={() => setCurrentView('CREATE')}
            onSelectJoinRoom={() => setCurrentView('JOIN')}
          />
        )}
      </main>

      {/* Room Full Modal Dialog */}
      {isRoomFullModalOpen && (
        <RoomFullModal
          roomId={blockedRoomInfo.roomId}
          maxCapacity={blockedRoomInfo.maxCapacity}
          onCreateNewRoom={() => {
            setIsRoomFullModalOpen(false);
            window.history.pushState({}, '', '/');
            setCurrentView('CREATE');
          }}
          onGoHome={() => {
            setIsRoomFullModalOpen(false);
            window.history.pushState({}, '', '/');
            setCurrentView('HOME');
          }}
        />
      )}
    </div>
  );
};

export default App;
