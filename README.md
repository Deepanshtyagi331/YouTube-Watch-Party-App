# YouTube Watch Party Web Application

A real-time, synchronized YouTube watch party web application where multiple users can connect to a shared room, view YouTube videos, chat, and react together in perfect sync.

## Project Structure
```text
/watch-party
├── /client          # React + Vite frontend
│   ├── /src
│   │   ├── /components
│   │   │   ├── VideoPlayer.tsx       # YouTube IFrame API wrapper
│   │   │   ├── ParticipantList.tsx   # Users list, badges & Host moderation controls
│   │   │   ├── PlaybackControls.tsx  # Play/Pause controls, YouTube link parser
│   │   │   ├── RoomHeader.tsx        # Room code, Copy-to-clipboard invite links
│   │   │   └── Chat.tsx              # Text chat and emoji reactions picker
│   │   ├── /pages
│   │   │   ├── Home.tsx              # Nickname registration, Create/Join page
│   │   │   └── Room.tsx              # Room dashboard layout
│   │   ├── /hooks
│   │   │   ├── useSocket.ts          # Socket.IO client instance caching hook
│   │   │   └── useYouTubePlayer.ts   # YT Player management, seek polling, echo suppression
│   │   ├── /context
│   │   │   └── RoomContext.tsx       # WebSocket event handlers, global room state
│   │   └── App.tsx                   # Page router
│
├── /server          # Node.js + Express + Socket.IO TypeScript backend
│   ├── /classes          # OOP Classes
│   │   ├── Room.ts           # Room representation: SQLite synced state, participants
│   │   ├── Participant.ts    # Participant metadata (id, username, role)
│   │   └── MessageHandler.ts # Handles socket events, room logic, kicks, chat
│   ├── /db
│   │   └── database.ts       # SQLite better-sqlite3 database initialization
│   ├── /middleware
│   │   └── roleGuard.ts      # Permission validation helper (requireRole)
│   ├── socketHandler.ts      # WebSockets connection hub
│   ├── roomManager.ts        # In-memory Room instances index (persisted from SQLite)
│   └── index.ts              # HTTP endpoints and Socket.IO server setup
```

---

## Local Setup

### Prerequisites
Ensure you have [Node.js](https://nodejs.org/) installed (v20+ recommended).

### 1. Set Up the Server
Navigate to the `/server` directory:
```bash
cd server
npm install
```
Configure environment variables in `/server/.env`:
```env
PORT=3001
CLIENT_URL=http://localhost:5173
```
Run in development mode:
```bash
npm run dev
```

### 2. Set Up the Client
Navigate to the `/client` directory in a new terminal window:
```bash
cd client
npm install
```
Configure environment variables in `/client/.env`:
```env
VITE_SERVER_URL=http://localhost:3001
```
Run in development mode:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Architecture Overview

### Real-Time Synchronization Flow
1. **Host/Moderator Playback Change**: An authorized client plays, pauses, seeks, or loads a new video.
2. **WebSocket Trigger**: The client emits an event (`play`, `pause`, `seek`, or `change_video`) to the server.
3. **Role Validation (Security)**: The server receives the event, looks up the user's role from the in-memory room map, and applies `roleGuard` validation. Unauthorized events are discarded.
4. **State Storage**: The server updates the Room object state, and commits it to the SQLite database (updating `is_playing`, `current_time`, and `video_id`).
5. **Global Sync Emission**: The server broadcasts `sync_state` containing `{ isPlaying, currentTime, videoId }` to all sockets connected to that room.
6. **Echo Suppression (Echo Loop Prevention)**:
   - When a client receives `sync_state`, they must update their local player (e.g. calling `player.playVideo()`).
   - Re-triggering playback normally fires the YouTube player's native `onStateChange` listener, which would ordinarily emit a `play` socket event back to the server, starting an infinite feedback loop.
   - We prevent this by setting a transient `isSyncing.current = true` flag on the client right before applying the programmatically received state. The local event handler reads this flag, suppresses the emission, and resets the flag back to `false`.

### SQLite DB Schema
The table structure:
```sql
CREATE TABLE rooms (
  id TEXT PRIMARY KEY,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  video_id TEXT DEFAULT 'dQw4w9WgXcQ',
  is_playing INTEGER DEFAULT 0,
  current_time REAL DEFAULT 0
);
```

---

## Trade-offs

1. **In-Memory Sessions vs. DB Rooms**: Room settings (`videoId`, `isPlaying`, `currentTime`) are saved in SQLite, so room states survive backend server restarts. However, participant lists and role assignments are in-memory (session-based) for speed and simplicity. If the server restarts, users are disconnected but can reconnect to the same room ID, which fetches its last state from the database.
2. **No Persistent User Accounts (Session Nicknames)**: Users register a temporary nickname upon joining. This avoids auth overhead (passwords, sessions, JWTs) but does not provide security verification for usernames across separate rooms.
3. **Sync Lag and Thresholds**: Network delays could cause continuous fine-seeking loops. To resolve this, a threshold of **2 seconds** is used. If a client's player is within 2 seconds of the server's time, seek commands are ignored, resulting in a smooth viewing experience.
4. **Spectator Click Blocker**: Standard participants have controls disabled. To ensure they cannot click on the iframe directly to play/pause, a transparent HTML overlay block intercepts all clicks. This is lightweight and reliable.

---

## Live URL
Backend: `https://watch-party-api-example.onrender.com`  
Frontend: `https://watch-party-example.vercel.app`
