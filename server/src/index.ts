import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { randomBytes } from 'crypto';
import roomManager from './roomManager';
import { setupSocketHandlers } from './socketHandler';

dotenv.config();

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 3001;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Build list of allowed origins from env (supports comma-separated list)
const allowedOrigins = CLIENT_URL
  .split(',')
  .map((o) => o.trim().replace(/\/$/, '')); // strip trailing slashes

const corsOptions = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    // Allow requests with no origin (e.g., curl, Render health checks)
    if (!origin) return callback(null, true);
    const normalised = origin.replace(/\/$/, '');
    if (allowedOrigins.includes(normalised)) {
      callback(null, true);
    } else {
      console.warn(`CORS blocked origin: ${origin}`);
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    }
  },
  methods: ['GET', 'POST'],
  credentials: true,
};

// Configure CORS to authorize the frontend URL
app.use(cors(corsOptions));
app.use(express.json());

// REST APIs
// 1. POST /api/rooms -> Create a room
app.post('/api/rooms', (req, res) => {
  try {
    const roomId = randomBytes(4).toString('hex'); // Create a random 8-character ID
    roomManager.createRoom(roomId);
    res.status(201).json({ roomId });
  } catch (err: any) {
    console.error('Failed to create room:', err);
    res.status(500).json({ error: 'Failed to create room' });
  }
});

// 2. GET /api/rooms/:roomId -> Check if room exists
app.get('/api/rooms/:roomId', (req, res) => {
  const { roomId } = req.params;
  try {
    const room = roomManager.getRoom(roomId);
    if (room) {
      res.json({ exists: true, roomId });
    } else {
      res.status(404).json({ exists: false, message: 'Room not found' });
    }
  } catch (err: any) {
    console.error('Failed to check room:', err);
    res.status(500).json({ error: 'Database check failed' });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.send('Server is healthy');
});

// Initialize Socket.IO Server
const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalised = origin.replace(/\/$/, '');
      if (allowedOrigins.includes(normalised)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    methods: ['GET', 'POST'],
    credentials: true,
  }
});

// Setup listeners
setupSocketHandlers(io);

// Start
server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Allowing CORS from origins: ${allowedOrigins.join(', ')}`);
});
