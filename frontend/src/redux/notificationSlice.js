import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as admin from '../services/adminService';
import { getErrorMessage } from '../services/api';

export const fetchNotifications = createAsyncThunk('notifications/fetch', async (_, { rejectWithValue }) => {
  try { return await admin.getNotifications(); } catch (e) { return rejectWithValue(getErrorMessage(e)); }
});
export const readNotification = createAsyncThunk('notifications/read', async (id, { rejectWithValue }) => {
  try { await admin.markNotificationRead(id); return id; } catch (e) { return rejectWithValue(getErrorMessage(e)); }
});
export const readAllNotifications = createAsyncThunk('notifications/readAll', async (_, { rejectWithValue }) => {
  try { await admin.markAllNotificationsRead(); return true; } catch (e) { return rejectWithValue(getErrorMessage(e)); }
});

const slice = createSlice({
  name: 'notifications',
  initialState: { items: [] },
  reducers: {
    addNotification(state, { payload }) {
      if (!payload) return;
      if (payload._id && state.items.some((n) => n._id === payload._id)) return;
      state.items.unshift({ isRead: false, createdAt: new Date().toISOString(), ...payload });
    },
    resetNotifications(state) { state.items = []; },
  },
  extraReducers: (b) => {
    b.addCase(fetchNotifications.fulfilled, (s, { payload }) => {
      s.items = Array.isArray(payload) ? payload : payload?.notifications || [];
    })
      .addCase(readNotification.fulfilled, (s, { payload }) => {
        const n = s.items.find((x) => x._id === payload);
        if (n) n.isRead = true;
      })
      .addCase(readAllNotifications.fulfilled, (s) => { s.items.forEach((n) => { n.isRead = true; }); });
  },
});

export const { addNotification, resetNotifications } = slice.actions;
export default slice.reducer;
