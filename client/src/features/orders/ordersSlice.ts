import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';
import type { Order, CheckoutResponse } from '../../types';

interface OrdersState {
  orders: Order[];
  checkout: CheckoutResponse | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: OrdersState = {
  orders: [],
  checkout: null,
  status: 'idle',
  error: null,
};

export const createCheckout = createAsyncThunk(
  'orders/checkout',
  async (
    payload: {
      items: { productId: string; quantity: number }[];
      shippingAddress?: Record<string, string>;
    },
    { rejectWithValue }
  ) => {
    try {
      const { data } = await api.post<CheckoutResponse>('/orders/checkout', payload);
      return data;
    } catch (err) {
      return rejectWithValue(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Checkout failed'
      );
    }
  }
);

export const confirmDemoPayment = createAsyncThunk(
  'orders/confirmDemo',
  async (orderId: string, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/orders/confirm-demo', { orderId });
      return data;
    } catch (err) {
      return rejectWithValue(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Payment failed'
      );
    }
  }
);

export const confirmStripePayment = createAsyncThunk(
  'orders/confirmStripe',
  async (orderId: string, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/orders/confirm-stripe', { orderId });
      return data;
    } catch (err) {
      return rejectWithValue(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Payment confirmation failed'
      );
    }
  }
);

export const fetchOrders = createAsyncThunk('orders/fetch', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get<{ orders: Order[] }>('/orders');
    return data.orders;
  } catch (err) {
    return rejectWithValue('Failed to load orders');
  }
});

const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    clearCheckout(state) {
      state.checkout = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createCheckout.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(createCheckout.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.checkout = action.payload;
      })
      .addCase(createCheckout.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) || 'Checkout failed';
      })
      .addCase(confirmDemoPayment.fulfilled, (state) => {
        state.status = 'succeeded';
      })
      .addCase(confirmStripePayment.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(confirmStripePayment.fulfilled, (state) => {
        state.status = 'succeeded';
      })
      .addCase(confirmStripePayment.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) || 'Payment confirmation failed';
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.orders = action.payload;
      });
  },
});

export const { clearCheckout } = ordersSlice.actions;
export default ordersSlice.reducer;
