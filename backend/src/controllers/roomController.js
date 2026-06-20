import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/ApiResponse.js';
import * as roomService from '../services/roomService.js';

export const createRoom = asyncHandler(async (req, res) => {
  const room = await roomService.createRoom(req.user._id, req.body);
  res.status(201).json(new ApiResponse(201, 'Room created', { room }));
});

export const getActiveRooms = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, category } = req.query;
  const data = await roomService.getActiveRooms(+page, +limit, category);
  res.json(new ApiResponse(200, 'Active rooms', data));
});

export const getRoomById = asyncHandler(async (req, res) => {
  const room = await roomService.getRoomById(req.params.roomId);
  res.json(new ApiResponse(200, 'Room details', { room }));
});

export const joinRoom = asyncHandler(async (req, res) => {
  const room = await roomService.joinRoom(req.params.roomId, req.user._id);
  res.json(new ApiResponse(200, 'Joined room', { room }));
});

export const leaveRoom = asyncHandler(async (req, res) => {
  await roomService.leaveRoom(req.params.roomId, req.user._id);
  res.json(new ApiResponse(200, 'Left room'));
});

export const takeSeat = asyncHandler(async (req, res) => {
  const room = await roomService.takeSeat(req.params.roomId, req.user._id, req.body.seatIndex);
  res.json(new ApiResponse(200, 'Seat taken', { room }));
});

export const leaveSeat = asyncHandler(async (req, res) => {
  const room = await roomService.leaveSeat(req.params.roomId, req.user._id);
  res.json(new ApiResponse(200, 'Left seat', { room }));
});

export const toggleMute = asyncHandler(async (req, res) => {
  const data = await roomService.setMuteState(req.params.roomId, req.user._id, req.body.targetUserId, req.body.muted);
  res.json(new ApiResponse(200, 'Mute toggled', data));
});

export const kickFromSeat = asyncHandler(async (req, res) => {
  const room = await roomService.kickFromSeat(req.params.roomId, req.user._id, req.body.targetUserId);
  res.json(new ApiResponse(200, 'Kicked from seat', { room }));
});

export const removeFromRoom = asyncHandler(async (req, res) => {
  await roomService.removeFromRoom(req.params.roomId, req.user._id, req.params.userId);
  res.json(new ApiResponse(200, 'User removed'));
});

export const lockSeat = asyncHandler(async (req, res) => {
  const room = await roomService.lockSeat(req.params.roomId, req.user._id, req.body.seatIndex);
  res.json(new ApiResponse(200, 'Seat lock toggled', { room }));
});

export const inviteToRoom = asyncHandler(async (req, res) => {
  const data = await roomService.inviteToRoom(req.params.roomId, req.user._id, req.body.userId);
  res.json(new ApiResponse(200, 'Invitation sent', data));
});

export const closeRoom = asyncHandler(async (req, res) => {
  await roomService.closeRoom(req.params.roomId, req.user._id);
  res.json(new ApiResponse(200, 'Room closed'));
});
