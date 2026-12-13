const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const getJwtSecret = require('../utils/getJwtSecret');
const isCurrentToken = require('../utils/isCurrentToken');

let io = null;

// Initialise Socket.io with JWT auth; joins rooms user:<id> and role:<role>
const initSocket = (httpServer) => {
  const jwtSecret = getJwtSecret();
  io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication required'));
      const decoded = jwt.verify(token, jwtSecret);
      const user = await User.findById(decoded.id).select('role isActive tokenVersion');
      if (!user || !user.isActive || !isCurrentToken(decoded, user)) return next(new Error('Invalid user'));
      socket.user = { id: String(user._id), role: user.role };
      next();
    } catch (e) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.user.id}`);
    socket.join(`role:${socket.user.role}`);
  });

  return io;
};

const getIO = () => io;
const disconnectUserSockets = (userId) => {
  if (io) io.in(`user:${String(userId)}`).disconnectSockets(true);
};

module.exports = { initSocket, getIO, disconnectUserSockets };
