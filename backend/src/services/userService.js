import User from '../models/User.js';
import Follow from '../models/Follow.js';
import ApiError from '../utils/ApiError.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../utils/cloudinaryUpload.js';
import { createNotification } from './notificationService.js';

export const getUserProfile = async (username, currentUserId) => {
  const user = await User.findOne({ username });
  if (!user) throw new ApiError(404, 'User not found');

  const isFollowing = currentUserId
    ? !!(await Follow.findOne({ follower: currentUserId, following: user._id }))
    : false;

  return { user, isFollowing };
};

export const updateProfile = async (userId, updates, avatarFile) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');

  if (updates.username && updates.username !== user.username) {
    const existing = await User.findOne({ username: updates.username });
    if (existing) throw new ApiError(409, 'Username already taken');
  }

  if (avatarFile) {
    if (user.avatar?.publicId) {
      await deleteFromCloudinary(user.avatar.publicId);
    }
    const uploaded = await uploadToCloudinary(avatarFile.buffer, 'youandme/avatars');
    user.avatar = { url: uploaded.url, publicId: uploaded.publicId };
  }

  const allowedFields = ['fullName', 'username', 'bio'];
  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      user[field] = updates[field];
    }
  }

  await user.save();
  return user;
};

export const toggleFollow = async (currentUserId, targetUserId) => {
  if (currentUserId.toString() === targetUserId.toString()) {
    throw new ApiError(400, 'Cannot follow yourself');
  }

  const targetUser = await User.findById(targetUserId);
  if (!targetUser) throw new ApiError(404, 'User not found');

  const existingFollow = await Follow.findOne({
    follower: currentUserId,
    following: targetUserId,
  });

  if (existingFollow) {
    await Follow.deleteOne({ _id: existingFollow._id });
    await User.findByIdAndUpdate(currentUserId, { $inc: { followingCount: -1 } });
    await User.findByIdAndUpdate(targetUserId, { $inc: { followersCount: -1 } });
    return { followed: false };
  }

  await Follow.create({ follower: currentUserId, following: targetUserId });
  await User.findByIdAndUpdate(currentUserId, { $inc: { followingCount: 1 } });
  await User.findByIdAndUpdate(targetUserId, { $inc: { followersCount: 1 } });

  const follower = await User.findById(currentUserId).select('username');
  await createNotification({
    recipientId: targetUserId,
    senderId: currentUserId,
    type: 'follow',
    content: `${follower.username} started following you`,
  });

  return { followed: true };
};

export const getFollowers = async (userId, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const followers = await Follow.find({ following: userId })
    .populate('follower', 'username fullName avatar isOnline level')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Follow.countDocuments({ following: userId });
  return { users: followers.map((f) => f.follower), total, page, pages: Math.ceil(total / limit) };
};

export const getFollowing = async (userId, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const following = await Follow.find({ follower: userId })
    .populate('following', 'username fullName avatar isOnline level')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Follow.countDocuments({ follower: userId });
  return { users: following.map((f) => f.following), total, page, pages: Math.ceil(total / limit) };
};

export const discoverUsers = async (currentUserId, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;

  const followingIds = (
    await Follow.find({ follower: currentUserId }).select('following')
  ).map((f) => f.following);

  const users = await User.find({
    _id: { $nin: [...followingIds, currentUserId] },
    isBanned: false,
  })
    .select('username fullName avatar bio isOnline level followersCount')
    .sort({ followersCount: -1 })
    .skip(skip)
    .limit(limit);

  const total = await User.countDocuments({
    _id: { $nin: [...followingIds, currentUserId] },
    isBanned: false,
  });

  return { users, total, page, pages: Math.ceil(total / limit) };
};

export const searchUsers = async (query, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(escaped, 'i');

  const users = await User.find({
    $or: [{ username: regex }, { fullName: regex }],
    isBanned: false,
  })
    .select('username fullName avatar bio isOnline level')
    .skip(skip)
    .limit(limit);

  const total = await User.countDocuments({
    $or: [{ username: regex }, { fullName: regex }],
    isBanned: false,
  });

  return { users, total, page, pages: Math.ceil(total / limit) };
};
