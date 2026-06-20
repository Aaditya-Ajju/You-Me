import Room, { MAX_SEATS } from '../models/Room.js';
import ApiError from '../utils/ApiError.js';
import { createNotification } from './notificationService.js';

const populateRoom = (query) =>
  query
    .populate('host', 'username fullName avatar level')
    .populate('seats.user', 'username fullName avatar isOnline level')
    .populate('audience', 'username fullName avatar isOnline level');

export const createRoom = async (userId, data) => {
  const seats = Array.from({ length: MAX_SEATS }, (_, i) => ({
    position: i,
    user: i === 0 ? userId : null,
    isMuted: i !== 0,
    isLocked: false,
  }));

  const room = await Room.create({
    name: data.name,
    description: data.description || '',
    host: userId,
    type: data.type || 'public',
    category: data.category || 'general',
    seats,
    audience: [],
  });

  return populateRoom(Room.findById(room._id));
};

export const getActiveRooms = async (page = 1, limit = 20, category) => {
  const skip = (page - 1) * limit;
  const query = { isActive: true, type: 'public' };
  if (category && category !== 'all') query.category = category;

  const rooms = await populateRoom(Room.find(query))
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Room.countDocuments(query);
  return { rooms, total, page, pages: Math.ceil(total / limit) };
};

export const getRoomById = async (roomId) => {
  const room = await populateRoom(Room.findById(roomId));
  if (!room) throw new ApiError(404, 'Room not found');
  return room;
};

export const joinRoom = async (roomId, userId) => {
  const room = await Room.findById(roomId);
  if (!room) throw new ApiError(404, 'Room not found');
  if (!room.isActive) throw new ApiError(400, 'Room is no longer active');

  const inSeat = room.seats.find((s) => s.user?.toString() === userId.toString());
  const inAudience = room.audience.some((id) => id.toString() === userId.toString());
  if (inSeat || inAudience) return populateRoom(Room.findById(roomId));

  await Room.findByIdAndUpdate(roomId, { $addToSet: { audience: userId } });
  return populateRoom(Room.findById(roomId));
};

export const leaveRoom = async (roomId, userId) => {
  const room = await Room.findById(roomId);
  if (!room) return room;

  const isHost = room.host.toString() === userId.toString();

  // Host never auto-leaves — only explicit closeRoom destroys it
  if (isHost) return room;

  // Remove from seat
  const seat = room.seats.find((s) => s.user?.toString() === userId.toString());
  if (seat) seat.user = null;

  // Remove from audience
  room.audience = room.audience.filter((id) => id.toString() !== userId.toString());

  await room.save();
  return room;
};

export const takeSeat = async (roomId, userId, seatIndex) => {
  const room = await Room.findById(roomId);
  if (!room) throw new ApiError(404, 'Room not found');
  if (!room.isActive) throw new ApiError(400, 'Room is no longer active');

  if (seatIndex < 0 || seatIndex >= MAX_SEATS) throw new ApiError(400, 'Invalid seat');

  const seat = room.seats[seatIndex];
  if (!seat) throw new ApiError(400, 'Seat not found');
  if (seat.user) throw new ApiError(400, 'Seat is already taken');
  if (seat.isLocked) throw new ApiError(400, 'Seat is locked');

  if (seatIndex === 0 && room.host.toString() !== userId.toString()) {
    throw new ApiError(403, 'Seat 1 is reserved for the host');
  }

  // Remove from any other seat
  room.seats.forEach((s) => {
    if (s.user?.toString() === userId.toString()) s.user = null;
  });

  // Remove from audience
  room.audience = room.audience.filter((id) => id.toString() !== userId.toString());

  seat.user = userId;
  seat.isMuted = true;
  await room.save();

  return populateRoom(Room.findById(roomId));
};

export const leaveSeat = async (roomId, userId) => {
  const room = await Room.findById(roomId);
  if (!room) throw new ApiError(404, 'Room not found');

  const seat = room.seats.find((s) => s.user?.toString() === userId.toString());
  if (!seat) throw new ApiError(400, 'You are not on a seat');

  if (seat.position === 0 && room.host.toString() === userId.toString()) {
    throw new ApiError(400, 'Host must end the room to leave seat 1');
  }

  seat.user = null;
  room.audience.push(userId);
  await room.save();

  return populateRoom(Room.findById(roomId));
};

export const setMuteState = async (roomId, actorId, targetUserId, muted) => {
  const room = await Room.findById(roomId);
  if (!room) throw new ApiError(404, 'Room not found');

  const isHost = room.host.toString() === actorId.toString();
  const isSelf = actorId.toString() === targetUserId.toString();

  if (!isHost && !isSelf) throw new ApiError(403, 'Not authorized');

  const seat = room.seats.find((s) => s.user?.toString() === targetUserId.toString());
  if (!seat) throw new ApiError(400, 'User is not on a seat');

  seat.isMuted = muted;
  await room.save();

  return { isMuted: seat.isMuted, userId: targetUserId, seatIndex: seat.position };
};

export const kickFromSeat = async (roomId, hostId, targetUserId) => {
  const room = await Room.findById(roomId);
  if (!room) throw new ApiError(404, 'Room not found');
  if (room.host.toString() !== hostId.toString()) throw new ApiError(403, 'Only host can kick');

  const seat = room.seats.find((s) => s.user?.toString() === targetUserId.toString());
  if (!seat) throw new ApiError(400, 'User is not on a seat');

  seat.user = null;
  room.audience.push(targetUserId);
  await room.save();

  return populateRoom(Room.findById(roomId));
};

export const removeFromRoom = async (roomId, hostId, targetUserId) => {
  const room = await Room.findById(roomId);
  if (!room) throw new ApiError(404, 'Room not found');
  if (room.host.toString() !== hostId.toString()) throw new ApiError(403, 'Only host can remove');

  room.seats.forEach((s) => {
    if (s.user?.toString() === targetUserId.toString()) s.user = null;
  });
  room.audience = room.audience.filter((id) => id.toString() !== targetUserId.toString());

  await room.save();
  return room;
};

export const lockSeat = async (roomId, hostId, seatIndex) => {
  const room = await Room.findById(roomId);
  if (!room) throw new ApiError(404, 'Room not found');
  if (room.host.toString() !== hostId.toString()) throw new ApiError(403, 'Only host');

  const seat = room.seats[seatIndex];
  if (!seat) throw new ApiError(400, 'Invalid seat');

  if (seat.user) {
    room.audience.push(seat.user);
    seat.user = null;
  }
  seat.isLocked = !seat.isLocked;
  await room.save();

  return populateRoom(Room.findById(roomId));
};

export const inviteToRoom = async (roomId, hostId, targetUserId) => {
  const room = await Room.findById(roomId);
  if (!room) throw new ApiError(404, 'Room not found');

  await createNotification({
    recipientId: targetUserId,
    senderId: hostId,
    type: 'room_invite',
    content: `invited you to join "${room.name}"`,
    metadata: { roomId: room._id },
  });

  return { invited: true };
};

export const closeRoom = async (roomId, userId) => {
  const room = await Room.findById(roomId);
  if (!room) throw new ApiError(404, 'Room not found');
  if (room.host.toString() !== userId.toString()) throw new ApiError(403, 'Only host');

  await Room.findByIdAndDelete(roomId);
  return { deleted: true };
};
