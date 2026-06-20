import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import userService from '../../services/userService';

export const fetchProfile = createAsyncThunk(
  'user/fetchProfile',
  async (username, { rejectWithValue }) => {
    try {
      const { data } = await userService.getProfile(username);
      return data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load profile');
    }
  }
);

export const updateProfile = createAsyncThunk(
  'user/updateProfile',
  async (formData, { rejectWithValue }) => {
    try {
      const { data } = await userService.updateProfile(formData);
      return data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Update failed');
    }
  }
);

export const toggleFollow = createAsyncThunk(
  'user/toggleFollow',
  async (userId, { rejectWithValue }) => {
    try {
      const { data } = await userService.toggleFollow(userId);
      return { userId, ...data.data };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Action failed');
    }
  }
);

export const fetchDiscover = createAsyncThunk(
  'user/fetchDiscover',
  async (page = 1, { rejectWithValue }) => {
    try {
      const { data } = await userService.discover(page);
      return data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load users');
    }
  }
);

export const searchUsers = createAsyncThunk(
  'user/searchUsers',
  async ({ query, page = 1 }, { rejectWithValue }) => {
    try {
      const { data } = await userService.search(query, page);
      return data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Search failed');
    }
  }
);

const initialState = {
  profile: null,
  isFollowing: false,
  discoverUsers: [],
  searchResults: [],
  isLoading: false,
  error: null,
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    clearProfile: (state) => {
      state.profile = null;
      state.isFollowing = false;
    },
    clearSearch: (state) => {
      state.searchResults = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProfile.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.profile = action.payload.user;
        state.isFollowing = action.payload.isFollowing;
      })
      .addCase(fetchProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.profile = action.payload.user;
      })
      .addCase(toggleFollow.fulfilled, (state, action) => {
        state.isFollowing = action.payload.followed;
        if (state.profile) {
          state.profile.followersCount += action.payload.followed ? 1 : -1;
        }
      })
      .addCase(fetchDiscover.fulfilled, (state, action) => {
        state.discoverUsers = action.payload.users;
      })
      .addCase(searchUsers.fulfilled, (state, action) => {
        state.searchResults = action.payload.users;
      });
  },
});

export const { clearProfile, clearSearch } = userSlice.actions;
export default userSlice.reducer;
