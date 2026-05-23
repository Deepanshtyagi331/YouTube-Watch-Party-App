import React, { createContext, useContext, useState, useEffect } from 'react';
import { useSocket } from '../hooks/useSocket';

export interface Participant {
  id: string;
  username: string;
  role: 'host' | 'moderator' | 'participant';
}

export interface SyncState {
  isPlaying: boolean;
  currentTime: number;
  videoId: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  message: string;
  type: 'user' | 'system';
  timestamp: string;
}

export interface EmojiReaction {
  userId: string;
  username: string;
  emoji: string;
  id: number;
}

interface RoomContextType {
  roomId: string | null;
  username: string;
  userId: string | null;
  role: 'host' | 'moderator' | 'participant' | null;
  participants: Participant[];
  syncState: SyncState;
  chatMessages: ChatMessage[];
  joined: boolean;
  error: string | null;
  emojiReaction: EmojiReaction | null;
  createRoom: (username: string) => Promise<string>;
  joinRoom: (roomId: string, username: string) => void;
  leaveRoom: () => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekVideo: (time: number) => void;
  changeVideo: (videoId: string) => void;
  assignRole: (userId: string, role: 'host' | 'moderator' | 'participant') => void;
  removeParticipant: (userId: string) => void;
  sendChatMessage: (message: string) => void;
  sendEmojiReaction: (emoji: string) => void;
  setError: (error: string | null) => void;
}

const RoomContext = createContext<RoomContextType | undefined>(undefined);

export const useRoom = () => {
  const context = useContext(RoomContext);
  if (!context) {
    throw new Error('useRoom must be used within a RoomProvider');
  }
  return context;
};

export const RoomProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const socket = useSocket();
  const [roomId, setRoomId] = useState<string | null>(null);
  const [username, setUsername] = useState<string>('');
  const [userId, setUserId] = useState<string | null>(null);
  const [role, setRole] = useState<'host' | 'moderator' | 'participant' | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [syncState, setSyncState] = useState<SyncState>({
    isPlaying: false,
    currentTime: 0,
    videoId: 'dQw4w9WgXcQ',
  });
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [joined, setJoined] = useState(false);
  const [error, setErrorState] = useState<string | null>(null);
  const [emojiReaction, setEmojiReaction] = useState<EmojiReaction | null>(null);

  const setError = (msg: string | null) => {
    setErrorState(msg);
  };

  const createRoom = async (user: string): Promise<string> => {
    try {
      const response = await fetch(`${import.meta.env.VITE_SERVER_URL || 'http://localhost:3001'}/api/rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) {
        throw new Error('Failed to create room');
      }
      const data = await response.json();
      setUsername(user);
      return data.roomId;
    } catch (err: any) {
      setErrorState('Could not connect to server.');
      throw err;
    }
  };

  const joinRoom = (rId: string, user: string) => {
    setUsername(user);
    if (!socket.connected) {
      socket.connect();
    }
    socket.emit('join_room', { roomId: rId, username: user });
  };

  const leaveRoom = () => {
    socket.emit('leave_room');
    socket.disconnect();
    setRoomId(null);
    setJoined(false);
    setRole(null);
    setParticipants([]);
    setChatMessages([]);
  };

  const playVideo = () => {
    socket.emit('play');
  };

  const pauseVideo = () => {
    socket.emit('pause');
  };

  const seekVideo = (time: number) => {
    socket.emit('seek', { time });
  };

  const changeVideo = (videoId: string) => {
    socket.emit('change_video', { videoId });
  };

  const assignRole = (targetId: string, targetRole: 'host' | 'moderator' | 'participant') => {
    socket.emit('assign_role', { userId: targetId, role: targetRole });
  };

  const removeParticipant = (targetId: string) => {
    socket.emit('remove_participant', { userId: targetId });
  };

  const sendChatMessage = (message: string) => {
    socket.emit('chat_message', { message });
  };

  const sendEmojiReaction = (emoji: string) => {
    socket.emit('emoji_reaction', { emoji });
  };

  useEffect(() => {
    const handleJoinSuccess = (data: {
      userId: string;
      username: string;
      role: 'host' | 'moderator' | 'participant';
      roomId: string;
      syncState: SyncState;
    }) => {
      setUserId(data.userId);
      setRole(data.role);
      setRoomId(data.roomId);
      setJoined(true);
      setSyncState(data.syncState);
      setErrorState(null);
    };

    const handleUserJoined = (data: { participants: Participant[] }) => {
      setParticipants(data.participants);
    };

    const handleUserLeft = (data: { participants: Participant[] }) => {
      setParticipants(data.participants);
    };

    const handleRoleAssigned = (data: { userId: string; role: 'host' | 'moderator' | 'participant'; participants: Participant[] }) => {
      setParticipants(data.participants);
      if (data.userId === socket.id) {
        setRole(data.role);
      }
    };

    const handleParticipantRemoved = (data: { userId: string; participants: Participant[] }) => {
      setParticipants(data.participants);
    };

    const handleKicked = () => {
      setRoomId(null);
      setJoined(false);
      setRole(null);
      setParticipants([]);
      setChatMessages([]);
      socket.disconnect();
      setErrorState('You have been removed from the watch party by the host.');
    };

    const handleSyncState = (data: SyncState) => {
      setSyncState(data);
    };

    const handleChatMessage = (data: ChatMessage) => {
      setChatMessages((prev) => [...prev, data]);
    };

    const handleEmojiReaction = (data: { userId: string; username: string; emoji: string }) => {
      setEmojiReaction({
        ...data,
        id: Date.now() + Math.random(),
      });
    };

    const handleErrorMessage = (message: string) => {
      setErrorState(message);
    };

    socket.on('join_success', handleJoinSuccess);
    socket.on('user_joined', handleUserJoined);
    socket.on('user_left', handleUserLeft);
    socket.on('role_assigned', handleRoleAssigned);
    socket.on('participant_removed', handleParticipantRemoved);
    socket.on('kicked', handleKicked);
    socket.on('sync_state', handleSyncState);
    socket.on('chat_message', handleChatMessage);
    socket.on('emoji_reaction', handleEmojiReaction);
    socket.on('error_message', handleErrorMessage);

    return () => {
      socket.off('join_success', handleJoinSuccess);
      socket.off('user_joined', handleUserJoined);
      socket.off('user_left', handleUserLeft);
      socket.off('role_assigned', handleRoleAssigned);
      socket.off('participant_removed', handleParticipantRemoved);
      socket.off('kicked', handleKicked);
      socket.off('sync_state', handleSyncState);
      socket.off('chat_message', handleChatMessage);
      socket.off('emoji_reaction', handleEmojiReaction);
      socket.off('error_message', handleErrorMessage);
    };
  }, [socket]);

  return (
    <RoomContext.Provider
      value={{
        roomId,
        username,
        userId,
        role,
        participants,
        syncState,
        chatMessages,
        joined,
        error,
        emojiReaction,
        createRoom,
        joinRoom,
        leaveRoom,
        playVideo,
        pauseVideo,
        seekVideo,
        changeVideo,
        assignRole,
        removeParticipant,
        sendChatMessage,
        sendEmojiReaction,
        setError,
      }}
    >
      {children}
    </RoomContext.Provider>
  );
};
