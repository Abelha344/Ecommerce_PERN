import api from './api';
import type { Product, User } from '../types';

export interface AdminProductsResponse {
  products: Product[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdminUser extends User {
  isActive: boolean;
  createdAt: string;
}

export interface AdminUsersResponse {
  users: AdminUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdminKpis {
  revenueCents: number;
  paidOrders: number;
  averageOrderValueCents: number;
  newCustomers: number;
  pendingOrders: number;
  paidOrdersInRange: number;
  cancelledOrders: number;
  totalOrders: number;
  totalProducts: number;
  activeProducts: number;
  outOfStock: number;
}

export interface AdminOverview {
  range: { from: string; to: string };
  kpis: AdminKpis;
  topProducts: Array<{
    productId: string | null;
    productName: string;
    unitsSold: number;
    revenueCents: number;
  }>;
  recentOrders: Array<{
    id: string;
    status: string;
    paymentStatus: string;
    totalCents: number;
    currency: string;
    createdAt: string;
    paidAt: string | null;
  }>;
}

export interface SalesPoint {
  date: string;
  orders: number;
  revenueCents: number;
}

export interface ProductInput {
  name: string;
  slug?: string;
  description?: string;
  price: number;
  compareAtPrice?: number | null;
  sku?: string;
  stockQuantity: number;
  category?: string;
  sellerName?: string;
  imageUrl?: string;
  freeShipping?: boolean;
  isFlashDeal?: boolean;
  isActive?: boolean;
}

export async function fetchAdminProducts(params?: {
  page?: number;
  search?: string;
  includeInactive?: boolean;
}) {
  const { data } = await api.get<AdminProductsResponse>('/admin/products', { params });
  return data;
}

export async function createAdminProduct(payload: ProductInput) {
  const { data } = await api.post<{ product: Product }>('/admin/products', payload);
  return data.product;
}

export async function updateAdminProduct(id: string, payload: Partial<ProductInput>) {
  const { data } = await api.put<{ product: Product }>(`/admin/products/${id}`, payload);
  return data.product;
}

export async function deleteAdminProduct(id: string, hard = false) {
  const { data } = await api.delete(`/admin/products/${id}`, {
    params: hard ? { hard: true } : undefined,
  });
  return data;
}

export async function fetchAdminUsers(params?: { page?: number; search?: string }) {
  const { data } = await api.get<AdminUsersResponse>('/admin/users', { params });
  return data;
}

export async function updateUserRole(id: string, role: 'customer' | 'admin') {
  const { data } = await api.patch<{ user: User }>(`/admin/users/${id}/role`, { role });
  return data.user;
}

export async function fetchAdminOverview(from: string, to: string) {
  const { data } = await api.get<AdminOverview>('/admin/analytics/overview', {
    params: { from, to },
  });
  return data;
}

export async function fetchAdminSales(from: string, to: string) {
  const { data } = await api.get<{ series: SalesPoint[] }>('/admin/analytics/sales', {
    params: { from, to },
  });
  return data.series;
}
