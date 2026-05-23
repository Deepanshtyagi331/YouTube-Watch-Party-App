import { Server } from 'socket.io';
import { Participant } from './Participant';
import db from '../db/database';

export interface SyncState {
  isPlaying: boolean;
  currentTime: number;
  videoId: string;
}

export class Room {
  roomId: string;
  participants: Map<string, Participant>;
  videoId: string;
  isPlaying: boolean;
  currentTime: number;

  constructor(roomId: string, videoId: string = 'dQw4w9WgXcQ', isPlaying: boolean = false, currentTime: number = 0) {
    this.roomId = roomId;
    this.participants = new Map();
    this.videoId = videoId;
    this.isPlaying = isPlaying;
    this.currentTime = currentTime;
  }

  addParticipant(p: Participant): void {
    this.participants.set(p.id, p);
  }

  removeParticipant(socketId: string): void {
    this.participants.delete(socketId);
  }

  assignRole(socketId: string, role: 'host' | 'moderator' | 'participant'): void {
    const participant = this.participants.get(socketId);
    if (participant) {
      participant.role = role;
    }
  }

  getState(): SyncState {
    return {
      isPlaying: this.isPlaying,
      currentTime: this.currentTime,
      videoId: this.videoId,
    };
  }

  saveState(): void {
    try {
      const stmt = db.prepare(`
        UPDATE rooms
        SET video_id = ?, is_playing = ?, current_time = ?
        WHERE id = ?
      `);
      stmt.run(this.videoId, this.isPlaying ? 1 : 0, this.currentTime, this.roomId);
    } catch (err) {
      console.error(`Failed to save room ${this.roomId} state to SQLite:`, err);
    }
  }

  broadcast(io: Server, event: string, data: any): void {
    io.to(this.roomId).emit(event, data);
  }

  getHostSocket(): string | null {
    for (const [socketId, participant] of this.participants.entries()) {
      if (participant.role === 'host') {
        return socketId;
      }
    }
    return null;
  }

  getParticipantsList() {
    return Array.from(this.participants.values());
  }
}
