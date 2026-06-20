import Message, { getConversationId } from '../models/Message.js';
import User from '../models/User.js';

export const getPrivateMessages = async (userId1, userId2, page = 1, limit = 50) => {
  const conversationId = getConversationId(userId1, userId2);
  const skip = (page - 1) * limit;

  const messages = await Message.find({ conversationId, isDeleted: false })
    .populate('sender', 'username fullName avatar')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Message.countDocuments({ conversationId, isDeleted: false });
  return { messages: messages.reverse(), total, page, pages: Math.ceil(total / limit) };
};

export const getConversations = async (userId) => {
  // Get latest message from each unique conversation
  const conversations = await Message.aggregate([
    {
      $match: {
        $or: [{ sender: userId }, { receiver: userId }],
        receiver: { $ne: null },
        isDeleted: false,
      },
    },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: '$conversationId',
        lastMessage: { $first: '$$ROOT' },
      },
    },
    { $sort: { 'lastMessage.createdAt': -1 } },
    { $limit: 50 },
  ]);

  // Populate user info for each conversation
  const populated = await Promise.all(
    conversations.map(async (conv) => {
      const otherId =
        conv.lastMessage.sender.toString() === userId.toString()
          ? conv.lastMessage.receiver
          : conv.lastMessage.sender;

      const otherUser = await User.findById(otherId).select(
        'username fullName avatar isOnline lastSeen'
      );

      return {
        conversationId: conv._id,
        user: otherUser,
        lastMessage: {
          content: conv.lastMessage.content,
          type: conv.lastMessage.type,
          createdAt: conv.lastMessage.createdAt,
          senderId: conv.lastMessage.sender,
        },
      };
    })
  );

  return populated;
};
