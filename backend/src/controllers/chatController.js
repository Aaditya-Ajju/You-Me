import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/ApiResponse.js';
import * as chatService from '../services/chatService.js';
import mongoose from 'mongoose';

export const getPrivateMessages = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { page = 1 } = req.query;
  const data = await chatService.getPrivateMessages(req.user._id, userId, +page);
  res.json(new ApiResponse(200, 'Messages loaded', data));
});

export const getConversations = asyncHandler(async (req, res) => {
  const data = await chatService.getConversations(
    new mongoose.Types.ObjectId(req.user._id)
  );
  res.json(new ApiResponse(200, 'Conversations loaded', data));
});
