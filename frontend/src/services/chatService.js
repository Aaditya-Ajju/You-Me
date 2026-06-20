import api from './api';

const chatService = {
  getConversations: () => api.get('/chat/conversations'),
  getPrivateMessages: (userId, page = 1) => api.get(`/chat/private/${userId}?page=${page}`),
};

export default chatService;
