import * as roomService from '../services/roomService.js';

export const registerRoomHandlers = (io, socket, onlineUsers) => {
  socket.on('voiceRoom:join', async ({ roomId }) => {
    try {
      // Prevent double socket-join
      if (socket.rooms.has(`voiceRoom:${roomId}`)) return;

      const room = await roomService.joinRoom(roomId, socket.user._id);
      socket.join(`voiceRoom:${roomId}`);

      socket.to(`voiceRoom:${roomId}`).emit('voiceRoom:userJoined', {
        user: { _id: socket.user._id, username: socket.user.username, fullName: socket.user.fullName, avatar: socket.user.avatar },
      });

      socket.emit('voiceRoom:joined', { room });
    } catch (err) {
      socket.emit('voiceRoom:error', { message: err.message });
    }
  });

  socket.on('voiceRoom:leave', async ({ roomId }) => {
    try {
      await roomService.leaveRoom(roomId, socket.user._id);
      socket.leave(`voiceRoom:${roomId}`);
      io.to(`voiceRoom:${roomId}`).emit('voiceRoom:userLeft', { userId: socket.user._id.toString() });
    } catch (err) {
      socket.emit('voiceRoom:error', { message: err.message });
    }
  });

  socket.on('voiceRoom:takeSeat', async ({ roomId, seatIndex }) => {
    try {
      const room = await roomService.takeSeat(roomId, socket.user._id, seatIndex);
      io.to(`voiceRoom:${roomId}`).emit('voiceRoom:roomUpdated', { room });
    } catch (err) {
      socket.emit('voiceRoom:error', { message: err.message });
    }
  });

  socket.on('voiceRoom:leaveSeat', async ({ roomId }) => {
    try {
      const room = await roomService.leaveSeat(roomId, socket.user._id);
      io.to(`voiceRoom:${roomId}`).emit('voiceRoom:roomUpdated', { room });
    } catch (err) {
      socket.emit('voiceRoom:error', { message: err.message });
    }
  });

  socket.on('voiceRoom:setMute', async ({ roomId, targetUserId, muted }) => {
    try {
      const data = await roomService.setMuteState(roomId, socket.user._id.toString(), targetUserId, muted);
      io.to(`voiceRoom:${roomId}`).emit('voiceRoom:muteToggled', data);
    } catch (err) {
      socket.emit('voiceRoom:error', { message: err.message });
    }
  });

  socket.on('voiceRoom:kickFromSeat', async ({ roomId, targetUserId }) => {
    try {
      const room = await roomService.kickFromSeat(roomId, socket.user._id.toString(), targetUserId);
      io.to(`voiceRoom:${roomId}`).emit('voiceRoom:roomUpdated', { room });
    } catch (err) {
      socket.emit('voiceRoom:error', { message: err.message });
    }
  });

  socket.on('voiceRoom:lockSeat', async ({ roomId, seatIndex }) => {
    try {
      const room = await roomService.lockSeat(roomId, socket.user._id.toString(), seatIndex);
      io.to(`voiceRoom:${roomId}`).emit('voiceRoom:roomUpdated', { room });
    } catch (err) {
      socket.emit('voiceRoom:error', { message: err.message });
    }
  });

  socket.on('voiceRoom:removeUser', async ({ roomId, targetUserId }) => {
    try {
      await roomService.removeFromRoom(roomId, socket.user._id.toString(), targetUserId);
      const targetSocketId = onlineUsers.get(targetUserId);
      if (targetSocketId) {
        io.to(targetSocketId).emit('voiceRoom:removed', { roomId });
        const targetSock = io.sockets.sockets.get(targetSocketId);
        if (targetSock) targetSock.leave(`voiceRoom:${roomId}`);
      }
      io.to(`voiceRoom:${roomId}`).emit('voiceRoom:userLeft', { userId: targetUserId });
    } catch (err) {
      socket.emit('voiceRoom:error', { message: err.message });
    }
  });

  socket.on('voiceRoom:close', async ({ roomId }) => {
    try {
      await roomService.closeRoom(roomId, socket.user._id.toString());
      io.to(`voiceRoom:${roomId}`).emit('voiceRoom:closed', { roomId });
    } catch (err) {
      socket.emit('voiceRoom:error', { message: err.message });
    }
  });

  // --- WebRTC Signaling ---
  // User signals they're ready for voice — broadcast to others in room
  socket.on('webrtc:ready', ({ roomId }) => {
    socket.to(`voiceRoom:${roomId}`).emit('webrtc:ready', {
      userId: socket.user._id.toString(),
    });
  });

  socket.on('webrtc:offer', ({ roomId, targetUserId, offer }) => {
    const targetSocketId = onlineUsers.get(targetUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit('webrtc:offer', {
        fromUserId: socket.user._id.toString(),
        offer,
        roomId,
      });
    }
  });

  socket.on('webrtc:answer', ({ roomId, targetUserId, answer }) => {
    const targetSocketId = onlineUsers.get(targetUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit('webrtc:answer', {
        fromUserId: socket.user._id.toString(),
        answer,
        roomId,
      });
    }
  });

  socket.on('webrtc:ice-candidate', ({ roomId, targetUserId, candidate }) => {
    const targetSocketId = onlineUsers.get(targetUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit('webrtc:ice-candidate', {
        fromUserId: socket.user._id.toString(),
        candidate,
        roomId,
      });
    }
  });
};
