import { createSlice, createAsyncThunk, type PayloadAction } from '@reduxjs/toolkit';
import api from '../../services/api';
import type { Product, ProductFilters, ProductsResponse, Category, Review } from '../../types';

interface ProductsState {
  items: Product[];
  selectedProduct: Product | null;
  categories: Category[];
  reviews: Review[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  filters: ProductFilters;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: ProductsState = {
  items: [],
  selectedProduct: null,
  categories: [],
  reviews: [],
  total: 0,
  page: 1,
  limit: 12,
  totalPages: 0,
  filters: { sort: 'popular', page: 1, limit: 12 },
  status: 'idle',
  error: null,
};

function extractError(err: unknown, fallback: string): string {
  return (
    (err as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback
  );
}

export const fetchProducts = createAsyncThunk(
  'products/fetchProducts',
  async (params: ProductFilters = {}, { rejectWithValue }) => {
    try {
      const { data } = await api.get<ProductsResponse>('/products', { params });
      return data;
    } catch (err) {
      return rejectWithValue(extractError(err, 'Failed to fetch products'));
    }
  }
);

export const fetchProductBySlug = createAsyncThunk(
  'products/fetchProductBySlug',
  async (slug: string, { rejectWithValue }) => {
    try {
      const { data } = await api.get<{ product: Product }>(`/products/${slug}`);
      return data.product;
    } catch (err) {
      return rejectWithValue(extractError(err, 'Failed to fetch product'));
    }
  }
);

export const fetchCategories = createAsyncThunk(
  'products/fetchCategories',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get<{ categories: Category[] }>('/products/categories');
      return data.categories;
    } catch (err) {
      return rejectWithValue(extractError(err, 'Failed to fetch categories'));
    }
  }
);

export const fetchReviews = createAsyncThunk(
  'products/fetchReviews',
  async (slug: string, { rejectWithValue }) => {
    try {
      const { data } = await api.get<{ reviews: Review[] }>(`/products/${slug}/reviews`);
      return data.reviews;
    } catch (err) {
      return rejectWithValue(extractError(err, 'Failed to fetch reviews'));
    }
  }
);

export const submitReview = createAsyncThunk(
  'products/submitReview',
  async (
    payload: { slug: string; rating: number; title?: string; body?: string },
    { rejectWithValue }
  ) => {
    try {
      await api.post(`/products/${payload.slug}/reviews`, payload);
      const { data } = await api.get<{ reviews: Review[] }>(
        `/products/${payload.slug}/reviews`
      );
      return data.reviews;
    } catch (err) {
      return rejectWithValue(extractError(err, 'Failed to submit review'));
    }
  }
);

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {
    setFilters(state, action: PayloadAction<Partial<ProductFilters>>) {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearSelectedProduct(state) {
      state.selectedProduct = null;
      state.reviews = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.products;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.limit = action.payload.limit;
        state.totalPages = action.payload.totalPages;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) || 'Failed to fetch products';
      })
      .addCase(fetchProductBySlug.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchProductBySlug.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.selectedProduct = action.payload;
      })
      .addCase(fetchProductBySlug.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) || 'Failed to fetch product';
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.categories = action.payload;
      })
      .addCase(fetchReviews.fulfilled, (state, action) => {
        state.reviews = action.payload;
      })
      .addCase(submitReview.fulfilled, (state, action) => {
        state.reviews = action.payload;
      });
  },
});

export const { setFilters, clearSelectedProduct } = productsSlice.actions;
export default productsSlice.reducer;
