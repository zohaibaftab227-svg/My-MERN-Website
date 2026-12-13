import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as cartService from '../services/cartService';
import { getErrorMessage } from '../services/api';

export const fetchWishlist = createAsyncThunk('wishlist/fetch', async (_, { rejectWithValue }) => {
  try { return await cartService.getWishlist(); } catch (e) { return rejectWithValue(getErrorMessage(e)); }
});
export const toggleWishlistItem = createAsyncThunk('wishlist/toggle', async (productId, { rejectWithValue, dispatch }) => {
  try {
    const res = await cartService.toggleWishlist(productId);
    dispatch(fetchWishlist());
    return { productId, ...res };
  } catch (e) { return rejectWithValue(getErrorMessage(e)); }
});

const slice = createSlice({
  name: 'wishlist',
  initialState: { items: [], loading: false },
  reducers: { resetWishlist(s) { s.items = []; } },
  extraReducers: (b) => {
    b.addCase(fetchWishlist.pending, (s) => { s.loading = true; })
      .addCase(fetchWishlist.fulfilled, (s, { payload }) => {
        s.loading = false;
        const list = Array.isArray(payload) ? payload : payload?.products || [];
        s.items = list.filter((p) => p && typeof p === 'object');
      })
      .addCase(fetchWishlist.rejected, (s) => { s.loading = false; });
  },
});

export const { resetWishlist } = slice.actions;
export default slice.reducer;
