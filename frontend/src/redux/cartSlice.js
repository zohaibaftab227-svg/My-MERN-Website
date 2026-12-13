import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as cartService from '../services/cartService';
import { getErrorMessage } from '../services/api';

const GUEST_CART_KEY = 'apnamart_guest_cart';

const readGuestCart = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]');
    return Array.isArray(stored) ? stored.filter((i) => i?.product?._id && Number.isInteger(i.quantity) && i.quantity > 0) : [];
  } catch (error) {
    console.error('Could not restore the guest cart from browser storage:', error);
    return [];
  }
};

const saveGuestCart = (items) => {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    throw new Error('Your browser could not save the shopping cart');
  }
};

const withAuth = (getState) => Boolean(getState().auth.token);
const fail = (error, rejectWithValue) => rejectWithValue(getErrorMessage(error));

export const fetchCart = createAsyncThunk('cart/fetch', async (_, { getState, rejectWithValue }) => {
  if (!withAuth(getState)) return { items: readGuestCart() };
  try { return await cartService.getCart(); } catch (e) { return fail(e, rejectWithValue); }
});

export const addCartItem = createAsyncThunk('cart/add', async ({ productId, quantity, product }, { getState, rejectWithValue }) => {
  if (withAuth(getState)) {
    try { return await cartService.addToCart(productId, quantity); } catch (e) { return fail(e, rejectWithValue); }
  }
  try {
    const items = readGuestCart();
    const existing = items.find((i) => i.product._id === productId);
    const itemProduct = product || existing?.product;
    if (!itemProduct) return rejectWithValue('Product details are unavailable. Reload the product and try again.');
    const nextQuantity = (existing?.quantity || 0) + quantity;
    if (!Number.isInteger(quantity) || quantity < 1 || nextQuantity > itemProduct.stock) {
      return rejectWithValue(`Only ${itemProduct.stock} unit(s) are available`);
    }
    if (existing) existing.quantity = nextQuantity;
    else items.push({ product: itemProduct, quantity });
    saveGuestCart(items);
    return { items };
  } catch (e) { return fail(e, rejectWithValue); }
});

export const updateCartItem = createAsyncThunk('cart/update', async ({ productId, quantity }, { getState, rejectWithValue }) => {
  if (withAuth(getState)) {
    try { return await cartService.updateCartItem(productId, quantity); } catch (e) { return fail(e, rejectWithValue); }
  }
  try {
    const items = readGuestCart();
    const item = items.find((i) => i.product._id === productId);
    if (!item) return rejectWithValue('Item not in cart');
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > item.product.stock) {
      return rejectWithValue(`Only ${item.product.stock} unit(s) are available`);
    }
    item.quantity = quantity;
    saveGuestCart(items);
    return { items };
  } catch (e) { return fail(e, rejectWithValue); }
});

export const removeCartItem = createAsyncThunk('cart/remove', async (productId, { getState, rejectWithValue }) => {
  if (withAuth(getState)) {
    try { return await cartService.removeCartItem(productId); } catch (e) { return fail(e, rejectWithValue); }
  }
  try {
    const items = readGuestCart().filter((i) => i.product._id !== productId);
    saveGuestCart(items);
    return { items };
  } catch (e) { return fail(e, rejectWithValue); }
});

export const clearCartItems = createAsyncThunk('cart/clear', async (_, { getState, rejectWithValue }) => {
  if (withAuth(getState)) {
    try { return await cartService.clearCart(); } catch (e) { return fail(e, rejectWithValue); }
  }
  try {
    saveGuestCart([]);
    return { items: [] };
  } catch (e) { return fail(e, rejectWithValue); }
});

const normalize = (payload) => {
  const items = (payload && payload.items) || (Array.isArray(payload) ? payload : []);
  return items.filter((i) => i && i.product && typeof i.product === 'object');
};

const slice = createSlice({
  name: 'cart',
  initialState: { items: readGuestCart(), loading: false },
  reducers: {
    resetCart(state) { state.items = []; },
  },
  extraReducers: (b) => {
    b.addCase(fetchCart.pending, (s) => { s.loading = true; });
    b.addCase(fetchCart.rejected, (s) => { s.loading = false; });
    [fetchCart, addCartItem, updateCartItem, removeCartItem, clearCartItems].forEach((t) =>
      b.addCase(t.fulfilled, (s, { payload }) => { s.loading = false; s.items = normalize(payload); })
    );
  },
});

export const { resetCart } = slice.actions;
export default slice.reducer;
