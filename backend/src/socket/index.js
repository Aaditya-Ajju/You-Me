import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { registerChatHandlers } from './chatHandler.js';
import { registerPresenceHandlers } from './presenceHandler.js';
import { registerRoomHandlers } from './roomHandler.js';
import { setIo } from '../services/notificationService.js';

const onlineUsers = new Map(); // userId -> socketId

export const getOnlineUsers = () => onlineUsers;

export const initSocket = (httpServer) => {
  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim());

  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
    pingTimeout: 60000,
  });

  // Auth middleware
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.split(' ')[1];

      if (!token) return next(new Error('Authentication required'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password -refreshToken');

      if (!user) return next(new Error('User not found'));
      if (user.isBanned) return next(new Error('Account banned'));

      socket.user = user;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  setIo(io);

  io.on('connection', async (socket) => {
    const userId = socket.user._id.toString();
    onlineUsers.set(userId, socket.id);

    try {
      await User.findByIdAndUpdate(userId, { isOnline: true, socketId: socket.id });
    } catch (err) {
      console.error(`Failed to update online status for ${userId}:`, err.message);
    }

    io.emit('user:online', { userId, isOnline: true });
    console.log(`⚡ ${socket.user.username} connected (${socket.id})`);

    registerChatHandlers(io, socket, onlineUsers);
    registerPresenceHandlers(io, socket, onlineUsers);
    registerRoomHandlers(io, socket, onlineUsers);

    socket.on('disconnect', async () => {
      onlineUsers.delete(userId);
      try {
        await User.findByIdAndUpdate(userId, {
          isOnline: false,
          lastSeen: new Date(),
          socketId: null,
        });
      } catch (err) {
        console.error(`Failed to update offline status for ${userId}:`, err.message);
      }
      io.emit('user:offline', { userId, isOnline: false, lastSeen: new Date() });
      console.log(`💤 ${socket.user.username} disconnected`);
    });

    socket.on('error', (err) => {
      console.error(`Socket error (${socket.user.username}):`, err.message);
    });
  });

  return io;
};
