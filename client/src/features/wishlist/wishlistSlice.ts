import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';
import type { Product } from '../../types';

interface WishlistState {
  productIds: string[];
  products: Product[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
}

const initialState: WishlistState = {
  productIds: [],
  products: [],
  status: 'idle',
};

export const fetchWishlistIds = createAsyncThunk('wishlist/fetchIds', async () => {
  const { data } = await api.get<{ productIds: string[] }>('/wishlist/ids');
  return data.productIds;
});

export const fetchWishlist = createAsyncThunk('wishlist/fetch', async () => {
  const { data } = await api.get<{ products: Product[] }>('/wishlist');
  return data.products;
});

export const toggleWishlist = createAsyncThunk(
  'wishlist/toggle',
  async ({ productId, isSaved }: { productId: string; isSaved: boolean }) => {
    if (isSaved) {
      await api.delete(`/wishlist/${productId}`);
      return { productId, added: false };
    }
    await api.post('/wishlist', { productId });
    return { productId, added: true };
  }
);

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState,
  reducers: {
    clearWishlist(state) {
      state.productIds = [];
      state.products = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWishlistIds.fulfilled, (state, action) => {
        state.productIds = action.payload;
      })
      .addCase(fetchWishlist.fulfilled, (state, action) => {
        state.products = action.payload;
        state.productIds = action.payload.map((p) => p.id);
        state.status = 'succeeded';
      })
      .addCase(toggleWishlist.fulfilled, (state, action) => {
        const { productId, added } = action.payload;
        if (added) {
          if (!state.productIds.includes(productId)) state.productIds.push(productId);
        } else {
          state.productIds = state.productIds.filter((id) => id !== productId);
          state.products = state.products.filter((p) => p.id !== productId);
        }
      });
  },
});

export const { clearWishlist } = wishlistSlice.actions;
export default wishlistSlice.reducer;
