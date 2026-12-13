import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as authService from '../services/authService';
import { TOKEN_KEY, USER_KEY, getErrorMessage } from '../services/api';

const readUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
};
const readToken = () => {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
};
const persist = (token, user) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch { /* ignore */ }
};
const clearStorage = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch { /* ignore */ }
};

export const loginUser = createAsyncThunk('auth/login', async (data, { rejectWithValue }) => {
  try { return await authService.login(data); } catch (e) { return rejectWithValue(getErrorMessage(e, 'Login failed')); }
});
export const registerSellerUser = createAsyncThunk('auth/registerSeller', async (data, { rejectWithValue }) => {
  try { return await authService.registerSeller(data); } catch (e) { return rejectWithValue(getErrorMessage(e, 'Could not create seller account')); }
});
export const fetchMe = createAsyncThunk('auth/me', async (_, { rejectWithValue }) => {
  try { return await authService.getMe(); } catch (e) { return rejectWithValue(getErrorMessage(e)); }
});
export const saveProfile = createAsyncThunk('auth/profile', async (data, { rejectWithValue }) => {
  try { return await authService.updateProfile(data); } catch (e) { return rejectWithValue(getErrorMessage(e, 'Could not update profile')); }
});
export const changePassword = createAsyncThunk('auth/changePassword', async (data, { rejectWithValue }) => {
  try { return await authService.changePassword(data); } catch (e) { return rejectWithValue(getErrorMessage(e, 'Could not change password')); }
});

const slice = createSlice({
  name: 'auth',
  initialState: { token: readToken(), user: readUser(), loading: false, error: null },
  reducers: {
    logout(state) {
      state.token = null;
      state.user = null;
      clearStorage();
    },
    clearAuthError(state) { state.error = null; },
  },
  extraReducers: (b) => {
    const onAuth = (state, { payload }) => {
      state.loading = false;
      state.error = null;
      state.token = payload.token;
      state.user = payload.user;
      persist(payload.token, payload.user);
    };
    b.addCase(loginUser.pending, (s) => { s.loading = true; s.error = null; })
      .addCase(loginUser.fulfilled, onAuth)
      .addCase(loginUser.rejected, (s, a) => { s.loading = false; s.error = a.payload; })
      .addCase(registerSellerUser.pending, (s) => { s.loading = true; s.error = null; })
      .addCase(registerSellerUser.fulfilled, onAuth)
      .addCase(registerSellerUser.rejected, (s, a) => { s.loading = false; s.error = a.payload; })
      .addCase(fetchMe.fulfilled, (s, { payload }) => {
        const user = payload.user || payload;
        s.user = { ...s.user, ...user };
        persist(null, s.user);
      })
      .addCase(saveProfile.fulfilled, (s, { payload }) => {
        const user = payload.user || payload;
        s.user = { ...s.user, ...user };
        persist(null, s.user);
      })
      .addCase(changePassword.fulfilled, (s, { payload }) => {
        s.token = payload.token;
        persist(payload.token, s.user);
      });
  },
});

export const { logout, clearAuthError } = slice.actions;
export default slice.reducer;
