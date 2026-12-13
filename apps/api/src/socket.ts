import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { verifyAccessToken } from './utils/jwt';
import { logger } from './utils/logger';

let io: SocketIOServer;

export function initSocket(httpServer: HttpServer) {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      credentials: true,
    },
  });

  // ─── Auth Middleware for Socket ──────────────────────────
  io.use((socket: Socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      // Allow unauthenticated connections for dashboard tracking
      if (socket.handshake.query.trackToken) {
        socket.data.trackToken = socket.handshake.query.trackToken;
        return next();
      }
      return next(new Error('Authentication required'));
    }
    try {
      const payload = verifyAccessToken(token);
      socket.data.userId = payload.userId;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  // ─── SOS Namespace ──────────────────────────────────────
  const sosNs = io.of('/sos');
  sosNs.on('connection', (socket: Socket) => {
    const userId = socket.data.userId;
    if (userId) {
      socket.join(`user:${userId}`);
      logger.info(`SOS socket connected: user ${userId}`);
    }

    socket.on('join:contact:room', (contactUserId: string) => {
      socket.join(`contact:${contactUserId}`);
    });

    socket.on('disconnect', () => {
      logger.info(`SOS socket disconnected: user ${userId}`);
    });
  });

  // ─── Location Namespace ─────────────────────────────────
  const locationNs = io.of('/location');
  locationNs.on('connection', (socket: Socket) => {
    const trackToken = socket.data.trackToken;
    const userId = socket.data.userId;

    if (trackToken) {
      socket.join(`track:${trackToken}`);
    }
    if (userId) {
      socket.join(`user:${userId}`);
    }

    socket.on('disconnect', () => {});
  });

  // ─── Community Namespace ────────────────────────────────
  const communityNs = io.of('/community');
  communityNs.on('connection', (socket: Socket) => {
    socket.join('community:global');
    socket.on('disconnect', () => {});
  });

  logger.info('Socket.IO initialized');
  return io;
}

export function getIO(): SocketIOServer {
  if (!io) throw new Error('Socket.IO not initialized');
  return io;
}
