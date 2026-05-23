import { Server, Socket } from 'socket.io';
import { RoomManager } from '../roomManager';
import { Participant } from './Participant';
import { requireRole } from '../middleware/roleGuard';

export class MessageHandler {
  private io: Server;
  private socket: Socket;
  private roomManager: RoomManager;

  constructor(io: Server, socket: Socket, rManager: RoomManager) {
    this.io = io;
    this.socket = socket;
    this.roomManager = rManager;
  }

  handleJoin({ roomId, username }: { roomId: string; username: string }): void {
    try {
      if (!roomId || !username) {
        this.socket.emit('error_message', 'Invalid room code or username.');
        return;
      }

      const room = this.roomManager.getRoom(roomId);
      if (!room) {
        this.socket.emit('error_message', 'Room not found.');
        return;
      }

      // Check if username is already taken in this room
      const usernameExists = Array.from(room.participants.values()).some(
        (p) => p.username.toLowerCase() === username.toLowerCase()
      );
      if (usernameExists) {
        this.socket.emit('error_message', 'Username is already taken in this room.');
        return;
      }

      // First user is Host, subsequent users are Participants
      const isFirst = room.participants.size === 0;
      const role = isFirst ? 'host' : 'participant';

      const participant = new Participant(this.socket.id, username, role);
      room.addParticipant(participant);

      // Join Socket.IO room
      this.socket.join(roomId);

      // Store room details on socket data
      this.socket.data.roomId = roomId;
      this.socket.data.username = username;
      this.socket.data.role = role;

      // Send join confirmation to the client who joined
      this.socket.emit('join_success', {
        userId: this.socket.id,
        username,
        role,
        roomId,
        syncState: room.getState(),
      });

      // Broadcast user_joined to other users in the room
      room.broadcast(this.io, 'user_joined', {
        username,
        userId: this.socket.id,
        role,
        participants: room.getParticipantsList(),
      });

      // Broadcast system message in chat
      room.broadcast(this.io, 'chat_message', {
        id: `sys-${Date.now()}`,
        senderId: 'system',
        senderName: 'System',
        message: `${username} joined the party.`,
        type: 'system',
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      this.socket.emit('error_message', err.message || 'Error joining room.');
    }
  }

  handleLeave(): void {
    const roomId = this.socket.data.roomId;
    if (!roomId) return;

    const room = this.roomManager.getRoom(roomId);
    if (!room) return;

    const username = this.socket.data.username;
    const userId = this.socket.id;
    const userRole = this.socket.data.role;

    // Remove participant from room
    room.removeParticipant(userId);
    this.socket.leave(roomId);

    // Clean up socket data
    this.socket.data.roomId = null;
    this.socket.data.username = null;
    this.socket.data.role = null;

    // Broadcast user_left
    room.broadcast(this.io, 'user_left', {
      username,
      userId,
      participants: room.getParticipantsList(),
    });

    // Broadcast system message
    room.broadcast(this.io, 'chat_message', {
      id: `sys-${Date.now()}`,
      senderId: 'system',
      senderName: 'System',
      message: `${username} left the party.`,
      type: 'system',
      timestamp: new Date().toISOString(),
    });

    // If room is empty, delete it from memory (persisted in DB)
    if (room.participants.size === 0) {
      this.roomManager.deleteRoom(roomId);
      return;
    }

    // Host transfer logic if host leaves
    if (userRole === 'host') {
      const remaining = room.getParticipantsList();
      if (remaining.length > 0) {
        const newHost = remaining[0];
        room.assignRole(newHost.id, 'host');

        // Update the new host's socket data if they are connected
        const hostSocket = this.io.sockets.sockets.get(newHost.id);
        if (hostSocket) {
          hostSocket.data.role = 'host';
        }

        room.broadcast(this.io, 'role_assigned', {
          userId: newHost.id,
          username: newHost.username,
          role: 'host',
          participants: room.getParticipantsList(),
        });

        room.broadcast(this.io, 'chat_message', {
          id: `sys-${Date.now()}`,
          senderId: 'system',
          senderName: 'System',
          message: `${newHost.username} has been promoted to Host.`,
          type: 'system',
          timestamp: new Date().toISOString(),
        });
      }
    }
  }

  handlePlay(): void {
    const roomId = this.socket.data.roomId;
    if (!roomId) return;

    const room = this.roomManager.getRoom(roomId);
    if (!room) return;

    try {
      requireRole(room, this.socket.id, 'host', 'moderator');
      room.isPlaying = true;
      room.saveState();
      room.broadcast(this.io, 'sync_state', room.getState());
    } catch (err: any) {
      this.socket.emit('error_message', 'Permission Denied: You cannot control playback.');
    }
  }

  handlePause(): void {
    const roomId = this.socket.data.roomId;
    if (!roomId) return;

    const room = this.roomManager.getRoom(roomId);
    if (!room) return;

    try {
      requireRole(room, this.socket.id, 'host', 'moderator');
      room.isPlaying = false;
      room.saveState();
      room.broadcast(this.io, 'sync_state', room.getState());
    } catch (err: any) {
      this.socket.emit('error_message', 'Permission Denied: You cannot control playback.');
    }
  }

  handleSeek({ time }: { time: number }): void {
    const roomId = this.socket.data.roomId;
    if (!roomId) return;

    const room = this.roomManager.getRoom(roomId);
    if (!room) return;

    try {
      requireRole(room, this.socket.id, 'host', 'moderator');
      room.currentTime = time;
      room.saveState();
      room.broadcast(this.io, 'sync_state', room.getState());
    } catch (err: any) {
      this.socket.emit('error_message', 'Permission Denied: You cannot control playback.');
    }
  }

  handleChangeVideo({ videoId }: { videoId: string }): void {
    const roomId = this.socket.data.roomId;
    if (!roomId) return;

    const room = this.roomManager.getRoom(roomId);
    if (!room) return;

    try {
      requireRole(room, this.socket.id, 'host', 'moderator');
      room.videoId = videoId;
      room.currentTime = 0;
      room.isPlaying = false; // Reset playback on new video
      room.saveState();
      room.broadcast(this.io, 'sync_state', room.getState());

      // Broadcast system message
      const participant = room.participants.get(this.socket.id);
      room.broadcast(this.io, 'chat_message', {
        id: `sys-${Date.now()}`,
        senderId: 'system',
        senderName: 'System',
        message: `${participant?.username || 'Someone'} changed the video.`,
        type: 'system',
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      this.socket.emit('error_message', 'Permission Denied: You cannot change the video.');
    }
  }

  handleAssignRole({ userId, role }: { userId: string; role: 'host' | 'moderator' | 'participant' }): void {
    const roomId = this.socket.data.roomId;
    if (!roomId) return;

    const room = this.roomManager.getRoom(roomId);
    if (!room) return;

    try {
      requireRole(room, this.socket.id, 'host'); // Only host can assign roles

      const targetParticipant = room.participants.get(userId);
      if (!targetParticipant) {
        this.socket.emit('error_message', 'Participant not found.');
        return;
      }

      if (role === 'host') {
        const oldHostId = this.socket.id;
        room.assignRole(oldHostId, 'moderator');
        this.socket.data.role = 'moderator';

        room.assignRole(userId, 'host');
        const targetSocket = this.io.sockets.sockets.get(userId);
        if (targetSocket) {
          targetSocket.data.role = 'host';
        }

        room.broadcast(this.io, 'role_assigned', {
          userId,
          username: targetParticipant.username,
          role: 'host',
          participants: room.getParticipantsList(),
        });

        room.broadcast(this.io, 'role_assigned', {
          userId: oldHostId,
          username: room.participants.get(oldHostId)?.username || 'Host',
          role: 'moderator',
          participants: room.getParticipantsList(),
        });

        room.broadcast(this.io, 'chat_message', {
          id: `sys-${Date.now()}`,
          senderId: 'system',
          senderName: 'System',
          message: `${targetParticipant.username} is now the Host.`,
          type: 'system',
          timestamp: new Date().toISOString(),
        });
      } else {
        room.assignRole(userId, role);
        const targetSocket = this.io.sockets.sockets.get(userId);
        if (targetSocket) {
          targetSocket.data.role = role;
        }

        room.broadcast(this.io, 'role_assigned', {
          userId,
          username: targetParticipant.username,
          role,
          participants: room.getParticipantsList(),
        });

        room.broadcast(this.io, 'chat_message', {
          id: `sys-${Date.now()}`,
          senderId: 'system',
          senderName: 'System',
          message: `${targetParticipant.username} has been assigned role ${role}.`,
          type: 'system',
          timestamp: new Date().toISOString(),
        });
      }
    } catch (err: any) {
      this.socket.emit('error_message', 'Permission Denied: Only the Host can change roles.');
    }
  }

  handleRemoveParticipant({ userId }: { userId: string }): void {
    const roomId = this.socket.data.roomId;
    if (!roomId) return;

    const room = this.roomManager.getRoom(roomId);
    if (!room) return;

    try {
      requireRole(room, this.socket.id, 'host');

      const targetParticipant = room.participants.get(userId);
      if (!targetParticipant) return;

      room.removeParticipant(userId);

      const targetSocket = this.io.sockets.sockets.get(userId);
      if (targetSocket) {
        targetSocket.emit('kicked');
        targetSocket.leave(roomId);
        targetSocket.data.roomId = null;
        targetSocket.data.username = null;
        targetSocket.data.role = null;
      }

      room.broadcast(this.io, 'participant_removed', {
        userId,
        participants: room.getParticipantsList(),
      });

      room.broadcast(this.io, 'chat_message', {
        id: `sys-${Date.now()}`,
        senderId: 'system',
        senderName: 'System',
        message: `${targetParticipant.username} has been removed by the Host.`,
        type: 'system',
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      this.socket.emit('error_message', 'Permission Denied: Only the Host can remove participants.');
    }
  }

  handleChatMessage({ message }: { message: string }): void {
    const roomId = this.socket.data.roomId;
    if (!roomId) return;

    const room = this.roomManager.getRoom(roomId);
    if (!room) return;

    const senderName = this.socket.data.username || 'Anonymous';
    
    room.broadcast(this.io, 'chat_message', {
      id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      senderId: this.socket.id,
      senderName,
      message,
      type: 'user',
      timestamp: new Date().toISOString(),
    });
  }

  handleEmojiReaction({ emoji }: { emoji: string }): void {
    const roomId = this.socket.data.roomId;
    if (!roomId) return;

    const room = this.roomManager.getRoom(roomId);
    if (!room) return;

    const username = this.socket.data.username || 'Anonymous';

    room.broadcast(this.io, 'emoji_reaction', {
      userId: this.socket.id,
      username,
      emoji,
    });
  }
}
