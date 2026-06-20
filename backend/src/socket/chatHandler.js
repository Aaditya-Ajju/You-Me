import Message, { getConversationId } from '../models/Message.js';

export const registerChatHandlers = (io, socket, onlineUsers) => {
  // Private message
  socket.on('message:private', async (data) => {
    try {
      const { receiverId, content, type = 'text', mediaUrl = '' } = data;
      const senderId = socket.user._id.toString();
      const conversationId = getConversationId(senderId, receiverId);

      const message = await Message.create({
        sender: senderId,
        receiver: receiverId,
        conversationId,
        content,
        type,
        mediaUrl,
      });

      const populated = await message.populate('sender', 'username fullName avatar');

      // Send to receiver if online
      const receiverSocketId = onlineUsers.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('message:received', populated);
      }

      // Acknowledge to sender
      socket.emit('message:sent', populated);
    } catch (err) {
      socket.emit('message:error', { message: err.message });
    }
  });

  // Room message — ephemeral, never saved to DB
  socket.on('message:room', async (data) => {
    try {
      const { roomId, content } = data;

      const msg = {
        _id: Date.now().toString(),
        sender: {
          _id: socket.user._id,
          username: socket.user.username,
          fullName: socket.user.fullName,
          avatar: socket.user.avatar,
        },
        content,
        createdAt: new Date(),
      };

      io.to(`voiceRoom:${roomId}`).emit('message:room:received', msg);
    } catch (err) {
      socket.emit('message:error', { message: err.message });
    }
  });

  // Typing indicators
  socket.on('typing:start', ({ receiverId, roomId }) => {
    const payload = {
      userId: socket.user._id,
      username: socket.user.username,
    };

    if (roomId) {
      socket.to(`room:${roomId}`).emit('typing:start', payload);
    } else if (receiverId) {
      const receiverSocketId = onlineUsers.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('typing:start', payload);
      }
    }
  });

  socket.on('typing:stop', ({ receiverId, roomId }) => {
    const payload = { userId: socket.user._id };

    if (roomId) {
      socket.to(`room:${roomId}`).emit('typing:stop', payload);
    } else if (receiverId) {
      const receiverSocketId = onlineUsers.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('typing:stop', payload);
      }
    }
  });

  // Reaction
  socket.on('message:react', async ({ messageId, emoji }) => {
    try {
      const message = await Message.findById(messageId);
      if (!message) return;

      const existing = message.reactions.find(
        (r) => r.user.toString() === socket.user._id.toString() && r.emoji === emoji
      );

      if (existing) {
        message.reactions.pull(existing._id);
      } else {
        message.reactions.push({ emoji, user: socket.user._id });
      }

      await message.save();

      const target = message.room
        ? `room:${message.room}`
        : null;

      const payload = { messageId, reactions: message.reactions };

      if (target) {
        io.to(target).emit('message:reacted', payload);
      } else {
        // Private message — notify both parties
        const otherId =
          message.sender.toString() === socket.user._id.toString()
            ? message.receiver.toString()
            : message.sender.toString();

        socket.emit('message:reacted', payload);
        const otherSocket = onlineUsers.get(otherId);
        if (otherSocket) io.to(otherSocket).emit('message:reacted', payload);
      }
    } catch (err) {
      socket.emit('message:error', { message: err.message });
    }
  });
};
