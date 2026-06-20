import Notification from '../models/Notification.js';
import { getOnlineUsers } from '../socket/index.js';

let ioInstance = null;

export const setIo = (io) => {
  ioInstance = io;
};

export const createNotification = async ({ recipientId, senderId, type, content, metadata = {} }) => {
  // Don't notify yourself
  if (recipientId.toString() === senderId.toString()) return null;

  const notification = await Notification.create({
    recipient: recipientId,
    sender: senderId,
    type,
    content,
    metadata,
  });

  const populated = await notification.populate('sender', 'username fullName avatar');

  // Real-time delivery
  if (ioInstance) {
    const onlineUsers = getOnlineUsers();
    const recipientSocketId = onlineUsers.get(recipientId.toString());
    if (recipientSocketId) {
      ioInstance.to(recipientSocketId).emit('notification:new', populated);
    }
  }

  return populated;
};

export const getNotifications = async (userId, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;

  const notifications = await Notification.find({ recipient: userId })
    .populate('sender', 'username fullName avatar')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Notification.countDocuments({ recipient: userId });
  const unreadCount = await Notification.countDocuments({ recipient: userId, isRead: false });

  return { notifications, total, unreadCount, page, pages: Math.ceil(total / limit) };
};

export const markAsRead = async (notificationId, userId) => {
  await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: userId },
    { isRead: true }
  );
};

export const markAllAsRead = async (userId) => {
  await Notification.updateMany(
    { recipient: userId, isRead: false },
    { isRead: true }
  );
};

export const getUnreadCount = async (userId) => {
  return Notification.countDocuments({ recipient: userId, isRead: false });
};
