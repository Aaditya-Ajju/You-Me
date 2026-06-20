import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/ApiResponse.js';
import ApiError from '../utils/ApiError.js';
import { uploadToCloudinary } from '../utils/cloudinaryUpload.js';

export const uploadChatImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'No image provided');
  }

  const result = await uploadToCloudinary(req.file.buffer, 'youandme/chat');
  res.status(201).json(
    new ApiResponse(201, 'Image uploaded', { url: result.url, publicId: result.publicId })
  );
});
