import { Server, Socket } from 'socket.io';
import { MessageHandler } from './classes/MessageHandler';
import roomManager from './roomManager';

export function setupSocketHandlers(io: Server) {
  io.on('connection', (socket: Socket) => {
    const handler = new MessageHandler(io, socket, roomManager);

    socket.on('join_room', (payload) => handler.handleJoin(payload));
    socket.on('leave_room', () => handler.handleLeave());
    
    socket.on('play', () => handler.handlePlay());
    socket.on('pause', () => handler.handlePause());
    socket.on('seek', (payload) => handler.handleSeek(payload));
    socket.on('change_video', (payload) => handler.handleChangeVideo(payload));
    
    socket.on('assign_role', (payload) => handler.handleAssignRole(payload));
    socket.on('remove_participant', (payload) => handler.handleRemoveParticipant(payload));
    
    socket.on('chat_message', (payload) => handler.handleChatMessage(payload));
    socket.on('emoji_reaction', (payload) => handler.handleEmojiReaction(payload));

    socket.on('disconnecting', () => {
      // Automatically handle clean-up if socket breaks
      handler.handleLeave();
    });

    socket.on('disconnect', () => {
      // Socket completely gone
    });
  });
}
