import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/ApiResponse.js';
import * as userService from '../services/userService.js';

export const getProfile = asyncHandler(async (req, res) => {
  const { username } = req.params;
  const currentUserId = req.user?._id;
  const data = await userService.getUserProfile(username, currentUserId);
  res.json(new ApiResponse(200, 'User profile', data));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateProfile(req.user._id, req.body, req.file);
  res.json(new ApiResponse(200, 'Profile updated', { user }));
});

export const followToggle = asyncHandler(async (req, res) => {
  const result = await userService.toggleFollow(req.user._id, req.params.userId);
  const message = result.followed ? 'Followed successfully' : 'Unfollowed successfully';
  res.json(new ApiResponse(200, message, result));
});

export const getFollowers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const data = await userService.getFollowers(req.params.userId, +page, +limit);
  res.json(new ApiResponse(200, 'Followers list', data));
});

export const getFollowing = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const data = await userService.getFollowing(req.params.userId, +page, +limit);
  res.json(new ApiResponse(200, 'Following list', data));
});

export const discover = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const data = await userService.discoverUsers(req.user._id, +page, +limit);
  res.json(new ApiResponse(200, 'Discover users', data));
});

export const search = asyncHandler(async (req, res) => {
  const { q, page = 1, limit = 20 } = req.query;
  if (!q || q.trim().length < 2) {
    return res.json(new ApiResponse(200, 'Search results', { users: [], total: 0 }));
  }
  const data = await userService.searchUsers(q.trim(), +page, +limit);
  res.json(new ApiResponse(200, 'Search results', data));
});
