import api from './api';

const userService = {
  getProfile: (username) => api.get(`/users/profile/${username}`),
  updateProfile: (formData) =>
    api.put('/users/profile', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  toggleFollow: (userId) => api.post(`/users/follow/${userId}`),
  getFollowers: (userId, page = 1) => api.get(`/users/${userId}/followers?page=${page}`),
  getFollowing: (userId, page = 1) => api.get(`/users/${userId}/following?page=${page}`),
  discover: (page = 1) => api.get(`/users/discover?page=${page}`),
  search: (query, page = 1) => api.get(`/users/search?q=${query}&page=${page}`),
};

export default userService;
