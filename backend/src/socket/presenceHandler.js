export const registerPresenceHandlers = (io, socket, onlineUsers) => {
  socket.on('room:join', (roomId) => {
    if (!roomId) return;
    socket.join(`room:${roomId}`);
    socket.to(`room:${roomId}`).emit('room:user:joined', {
      userId: socket.user._id,
      username: socket.user.username,
      avatar: socket.user.avatar,
    });
  });

  socket.on('room:leave', (roomId) => {
    if (!roomId) return;
    socket.leave(`room:${roomId}`);
    socket.to(`room:${roomId}`).emit('room:user:left', {
      userId: socket.user._id,
      username: socket.user.username,
    });
  });

  socket.on('presence:check', (userIds) => {
    if (!Array.isArray(userIds)) return;
    const statuses = userIds.map((id) => ({
      userId: id,
      isOnline: onlineUsers.has(id),
    }));
    socket.emit('presence:status', statuses);
  });
};
