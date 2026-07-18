import { createSlice, createAsyncThunk, type PayloadAction } from '@reduxjs/toolkit';
import api from '../../services/api';
import type { AuthResponse, User } from '../../types';

interface UserAuthState {
  user: User | null;
  token: string | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const TOKEN_KEY = 'token';

const initialState: UserAuthState = {
  user: null,
  token: localStorage.getItem(TOKEN_KEY),
  status: 'idle',
  error: null,
};

function extractError(err: unknown, fallback: string): string {
  return (
    (err as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback
  );
}

export const register = createAsyncThunk(
  'userAuth/register',
  async (
    payload: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
    },
    { rejectWithValue }
  ) => {
    try {
      const { data } = await api.post<AuthResponse>('/auth/register', payload);
      localStorage.setItem(TOKEN_KEY, data.token);
      return data;
    } catch (err) {
      return rejectWithValue(extractError(err, 'Registration failed'));
    }
  }
);

export const login = createAsyncThunk(
  'userAuth/login',
  async (payload: { email: string; password: string }, { rejectWithValue }) => {
    try {
      const { data } = await api.post<AuthResponse>('/auth/login', payload);
      localStorage.setItem(TOKEN_KEY, data.token);
      return data;
    } catch (err) {
      return rejectWithValue(extractError(err, 'Login failed'));
    }
  }
);

export const fetchCurrentUser = createAsyncThunk(
  'userAuth/fetchCurrentUser',
  async (_, { rejectWithValue, getState }) => {
    const token = (getState() as { userAuth: UserAuthState }).userAuth.token;
    if (!token) {
      return rejectWithValue('No token');
    }

    try {
      const { data } = await api.get<{ user: User }>('/auth/me');
      return data.user;
    } catch (err) {
      localStorage.removeItem(TOKEN_KEY);
      return rejectWithValue(extractError(err, 'Session expired'));
    }
  }
);

const userAuthSlice = createSlice({
  name: 'userAuth',
  initialState,
  reducers: {
    logout(state) {
      state.user = null;
      state.token = null;
      state.status = 'idle';
      state.error = null;
      localStorage.removeItem(TOKEN_KEY);
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(register.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action: PayloadAction<AuthResponse>) => {
        state.status = 'succeeded';
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(register.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) || 'Registration failed';
      })
      .addCase(login.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action: PayloadAction<AuthResponse>) => {
        state.status = 'succeeded';
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(login.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) || 'Login failed';
      })
      .addCase(fetchCurrentUser.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action: PayloadAction<User>) => {
        state.status = 'succeeded';
        state.user = action.payload;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.status = 'idle';
        state.user = null;
        state.token = null;
      });
  },
});

export const { logout, clearAuthError } = userAuthSlice.actions;
export const selectUser = (state: { userAuth: UserAuthState }) => state.userAuth.user;
export const selectIsAuthenticated = (state: { userAuth: UserAuthState }) =>
  Boolean(state.userAuth.token && state.userAuth.user);
export const selectAuthStatus = (state: { userAuth: UserAuthState }) => state.userAuth.status;

export default userAuthSlice.reducer;
