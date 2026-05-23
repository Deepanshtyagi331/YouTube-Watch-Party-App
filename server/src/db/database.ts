import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.resolve(__dirname, '../../watch-party.db');
const db = new Database(dbPath);

// Initialize rooms table
db.exec(`
  CREATE TABLE IF NOT EXISTS rooms (
    id TEXT PRIMARY KEY,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    video_id TEXT DEFAULT 'dQw4w9WgXcQ',
    is_playing INTEGER DEFAULT 0,
    current_time REAL DEFAULT 0
  );
`);

export default db;
