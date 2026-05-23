import { Room } from './classes/Room';
import db from './db/database';

class RoomManager {
  private rooms: Map<string, Room> = new Map();

  getRoom(roomId: string): Room | null {
    // 1. Check in-memory rooms
    if (this.rooms.has(roomId)) {
      return this.rooms.get(roomId)!;
    }

    // 2. Check SQLite database
    try {
      const stmt = db.prepare('SELECT * FROM rooms WHERE id = ?');
      const row = stmt.get(roomId) as { id: string; video_id: string; is_playing: number; current_time: number } | undefined;
      
      if (row) {
        // Instantiate room in memory using SQLite saved state
        const room = new Room(row.id, row.video_id, row.is_playing === 1, row.current_time);
        this.rooms.set(roomId, room);
        return room;
      }
    } catch (err) {
      console.error('Error fetching room from SQLite database:', err);
    }

    return null;
  }

  createRoom(roomId: string): Room {
    const defaultVideo = 'dQw4w9WgXcQ';
    try {
      const stmt = db.prepare('INSERT INTO rooms (id, video_id, is_playing, current_time) VALUES (?, ?, ?, ?)');
      stmt.run(roomId, defaultVideo, 0, 0);
    } catch (err) {
      console.error('Error creating room in SQLite database:', err);
    }

    const room = new Room(roomId, defaultVideo, false, 0);
    this.rooms.set(roomId, room);
    return room;
  }

  deleteRoom(roomId: string): void {
    this.rooms.delete(roomId);
  }
}

export const roomManager = new RoomManager();
export type { RoomManager };
export default roomManager;
