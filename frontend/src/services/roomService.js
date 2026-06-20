import api from './api';

const roomService = {
  createRoom: (data) => api.post('/rooms', data),
  getActiveRooms: (page = 1, category) =>
    api.get(`/rooms?page=${page}${category ? `&category=${category}` : ''}`),
  getRoomById: (roomId) => api.get(`/rooms/${roomId}`),
  joinRoom: (roomId) => api.post(`/rooms/${roomId}/join`),
  leaveRoom: (roomId) => api.post(`/rooms/${roomId}/leave`),
  takeSeat: (roomId, seatIndex) => api.post(`/rooms/${roomId}/seat/take`, { seatIndex }),
  leaveSeat: (roomId) => api.post(`/rooms/${roomId}/seat/leave`),
  toggleMute: (roomId, targetUserId) => api.patch(`/rooms/${roomId}/mute`, { targetUserId }),
  kickFromSeat: (roomId, targetUserId) => api.post(`/rooms/${roomId}/seat/kick`, { targetUserId }),
  lockSeat: (roomId, seatIndex) => api.post(`/rooms/${roomId}/seat/lock`, { seatIndex }),
  inviteToRoom: (roomId, userId) => api.post(`/rooms/${roomId}/invite`, { userId }),
  removeUser: (roomId, userId) => api.delete(`/rooms/${roomId}/user/${userId}`),
  closeRoom: (roomId) => api.post(`/rooms/${roomId}/close`),
  getFollowing: (userId) => api.get(`/users/${userId}/following`),
};

export default roomService;
