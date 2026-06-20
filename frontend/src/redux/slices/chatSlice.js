import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import chatService from '../../services/chatService';

export const fetchConversations = createAsyncThunk(
  'chat/fetchConversations',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await chatService.getConversations();
      return data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load conversations');
    }
  }
);

export const fetchMessages = createAsyncThunk(
  'chat/fetchMessages',
  async ({ userId, page = 1 }, { rejectWithValue }) => {
    try {
      const { data } = await chatService.getPrivateMessages(userId, page);
      return { ...data.data, userId };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load messages');
    }
  }
);

const initialState = {
  conversations: [],
  activeChat: null, // { userId, username, fullName, avatar }
  messages: [],
  typingUsers: {},
  isLoading: false,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setActiveChat: (state, action) => {
      state.activeChat = action.payload;
      state.messages = [];
    },
    clearActiveChat: (state) => {
      state.activeChat = null;
      state.messages = [];
      state.typingUsers = {};
    },
    addMessage: (state, action) => {
      state.messages.push(action.payload);
    },
    setTyping: (state, action) => {
      const { userId, username } = action.payload;
      state.typingUsers[userId] = username;
    },
    clearTyping: (state, action) => {
      delete state.typingUsers[action.payload.userId];
    },
    updateReactions: (state, action) => {
      const { messageId, reactions } = action.payload;
      const msg = state.messages.find((m) => m._id === messageId);
      if (msg) msg.reactions = reactions;
    },
    updateConversationLastMessage: (state, action) => {
      const msg = action.payload;
      const otherId = msg.sender?._id || msg.sender;
      const idx = state.conversations.findIndex(
        (c) => c.user?._id === otherId
      );
      if (idx >= 0) {
        state.conversations[idx].lastMessage = {
          content: msg.content,
          type: msg.type,
          createdAt: msg.createdAt,
          senderId: otherId,
        };
        // Move to top
        const [conv] = state.conversations.splice(idx, 1);
        state.conversations.unshift(conv);
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.conversations = action.payload;
      })
      .addCase(fetchMessages.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.isLoading = false;
        state.messages = action.payload.messages;
      })
      .addCase(fetchMessages.rejected, (state) => {
        state.isLoading = false;
      });
  },
});

export const {
  setActiveChat,
  clearActiveChat,
  addMessage,
  setTyping,
  clearTyping,
  updateReactions,
  updateConversationLastMessage,
} = chatSlice.actions;

export default chatSlice.reducer;
