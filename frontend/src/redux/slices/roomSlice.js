import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import roomServiceApi from '../../services/roomService';

export const fetchActiveRooms = createAsyncThunk(
  'room/fetchActive',
  async ({ page = 1, category } = {}, { rejectWithValue }) => {
    try {
      const { data } = await roomServiceApi.getActiveRooms(page, category);
      return data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load rooms');
    }
  }
);

export const fetchRoom = createAsyncThunk(
  'room/fetchRoom',
  async (roomId, { rejectWithValue }) => {
    try {
      const { data } = await roomServiceApi.getRoomById(roomId);
      return data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Room not found');
    }
  }
);

export const createRoom = createAsyncThunk(
  'room/create',
  async (roomData, { rejectWithValue }) => {
    try {
      const { data } = await roomServiceApi.createRoom(roomData);
      return data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create room');
    }
  }
);

const initialState = {
  rooms: [],
  currentRoom: null,
  isLoading: false,
  error: null,
};

const roomSlice = createSlice({
  name: 'room',
  initialState,
  reducers: {
    clearCurrentRoom: (state) => {
      state.currentRoom = null;
    },
    setCurrentRoom: (state, action) => {
      state.currentRoom = action.payload.room;
    },
    addAudienceUser: (state, action) => {
      if (!state.currentRoom) return;
      const user = action.payload.user;
      const exists = state.currentRoom.audience?.some(
        (u) => (u._id || u) === user._id
      );
      if (!exists) {
        state.currentRoom.audience = state.currentRoom.audience || [];
        state.currentRoom.audience.push(user);
      }
    },
    removeUser: (state, action) => {
      if (!state.currentRoom) return;
      const uid = action.payload.userId;
      state.currentRoom.seats?.forEach((s) => {
        if (s.user && (s.user._id || s.user) === uid) s.user = null;
      });
      state.currentRoom.audience = (state.currentRoom.audience || []).filter(
        (u) => (u._id || u) !== uid
      );
    },
    updateMute: (state, action) => {
      if (!state.currentRoom) return;
      const { seatIndex, isMuted } = action.payload;
      if (state.currentRoom.seats?.[seatIndex]) {
        state.currentRoom.seats[seatIndex].isMuted = isMuted;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchActiveRooms.pending, (state) => { state.isLoading = true; })
      .addCase(fetchActiveRooms.fulfilled, (state, action) => {
        state.isLoading = false;
        state.rooms = action.payload.rooms;
      })
      .addCase(fetchActiveRooms.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      .addCase(fetchRoom.pending, (state) => { state.isLoading = true; })
      .addCase(fetchRoom.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentRoom = action.payload.room;
      })
      .addCase(fetchRoom.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      .addCase(createRoom.fulfilled, (state, action) => {
        state.rooms.unshift(action.payload.room);
      });
  },
});

export const {
  clearCurrentRoom,
  setCurrentRoom,
  addAudienceUser,
  removeUser,
  updateMute,
} = roomSlice.actions;

export default roomSlice.reducer;
