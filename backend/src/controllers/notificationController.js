import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/ApiResponse.js';
import * as notificationService from '../services/notificationService.js';

export const getNotifications = asyncHandler(async (req, res) => {
  const { page = 1 } = req.query;
  const data = await notificationService.getNotifications(req.user._id, +page);
  res.json(new ApiResponse(200, 'Notifications', data));
});

export const markAsRead = asyncHandler(async (req, res) => {
  await notificationService.markAsRead(req.params.id, req.user._id);
  res.json(new ApiResponse(200, 'Marked as read'));
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  await notificationService.markAllAsRead(req.user._id);
  res.json(new ApiResponse(200, 'All notifications marked as read'));
});

export const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await notificationService.getUnreadCount(req.user._id);
  res.json(new ApiResponse(200, 'Unread count', { count }));
});
