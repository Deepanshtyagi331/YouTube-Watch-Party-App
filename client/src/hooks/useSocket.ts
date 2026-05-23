import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

// Shared socket instance to prevent multiple connections across pages/components
let socketInstance: Socket | null = null;

export function useSocket(): Socket {
  const socketRef = useRef<Socket | null>(null);

  if (!socketInstance) {
    socketInstance = io(SERVER_URL, {
      autoConnect: false,
      withCredentials: true,
    });
  }

  socketRef.current = socketInstance;

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;

    const onConnect = () => console.log('Socket connected:', socket.id);
    const onDisconnect = () => console.log('Socket disconnected');

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);

  return socketRef.current;
}
