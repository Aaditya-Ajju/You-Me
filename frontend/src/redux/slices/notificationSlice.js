import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import notificationServiceApi from '../../services/notificationService';

export const fetchNotifications = createAsyncThunk(
  'notification/fetch',
  async (page = 1, { rejectWithValue }) => {
    try {
      const { data } = await notificationServiceApi.getNotifications(page);
      return data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed');
    }
  }
);

export const fetchUnreadCount = createAsyncThunk(
  'notification/unreadCount',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await notificationServiceApi.getUnreadCount();
      return data.data.count;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed');
    }
  }
);

export const markAllRead = createAsyncThunk(
  'notification/markAllRead',
  async (_, { rejectWithValue }) => {
    try {
      await notificationServiceApi.markAllAsRead();
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed');
    }
  }
);

const initialState = {
  notifications: [],
  unreadCount: 0,
  isLoading: false,
};

const notificationSlice = createSlice({
  name: 'notification',
  initialState,
  reducers: {
    addNotification: (state, action) => {
      state.notifications.unshift(action.payload);
      state.unreadCount += 1;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => { state.isLoading = true; })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.isLoading = false;
        state.notifications = action.payload.notifications;
        state.unreadCount = action.payload.unreadCount;
      })
      .addCase(fetchNotifications.rejected, (state) => { state.isLoading = false; })
      .addCase(fetchUnreadCount.fulfilled, (state, action) => {
        state.unreadCount = action.payload;
      })
      .addCase(markAllRead.fulfilled, (state) => {
        state.unreadCount = 0;
        state.notifications.forEach((n) => { n.isRead = true; });
      });
  },
});

export const { addNotification } = notificationSlice.actions;
export default notificationSlice.reducer;
