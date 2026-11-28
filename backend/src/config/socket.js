const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let ioInstance = null;

/**
 * Parse comma-separated CORS origins into an array or wildcard.
 * @returns {string[]|string}
 */
const getAllowedOrigins = () => {
  const raw = process.env.CORS_ORIGIN || '*';
  if (raw === '*') return '*';
  return raw.split(',').map((origin) => origin.trim()).filter(Boolean);
};

/**
 * Initialize Socket.IO server with JWT authentication and room subscriptions.
 * @param {import('http').Server} httpServer
 * @returns {Server}
 */
const initSocket = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: getAllowedOrigins(),
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      credentials: true,
    },
  });

  ioInstance.use((socket, next) => {
    const authHeader = socket.handshake.headers?.authorization;
    const token =
      socket.handshake.auth?.token ||
      (authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null);

    if (!token) {
      return next(new Error('Authentication error: Token required'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded;
      return next();
    } catch {
      return next(new Error('Authentication error: Invalid token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const { id, role } = socket.user;
    socket.join(`user:${id}`);
    if (role) {
      socket.join(`role:${role}`);
    }

    socket.emit('connected', {
      message: 'Connected to CareVanta AI real-time service',
      userId: id,
      role,
    });

    socket.on('subscribe:monitoring', (targetUserId) => {
      if (role === 'admin' || role === 'caretaker' || String(id) === String(targetUserId)) {
        socket.join(`monitoring:${targetUserId}`);
      }
    });

    socket.on('disconnect', () => {
      // Socket.IO automatically cleans up room memberships on disconnect
    });
  });

  return ioInstance;
};

/**
 * Get the initialized Socket.IO instance.
 * @returns {Server|null}
 */
const getIO = () => ioInstance;

/**
 * Emit an event to a specific user's room if Socket.IO is initialized.
 * @param {string} userId
 * @param {string} event
 * @param {unknown} payload
 */
const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId}`).emit(event, payload);
};

/**
 * Emit an event to all sockets belonging to a role.
 * @param {string} role
 * @param {string} event
 * @param {unknown} payload
 */
const emitToRole = (role, event, payload) => {
  if (!ioInstance || !role) return;
  ioInstance.to(`role:${role}`).emit(event, payload);
};

/**
 * Emit a monitoring update to subscribers of a specific user's monitoring channel.
 * @param {string} userId
 * @param {string} event
 * @param {unknown} payload
 */
const emitMonitoringUpdate = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`monitoring:${userId}`).emit(event, payload);
};

module.exports = {
  initSocket,
  getIO,
  emitToUser,
  emitToRole,
  emitMonitoringUpdate,
};
