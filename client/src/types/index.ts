export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'customer' | 'admin';
  phone?: string | null;
  avatarUrl?: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  imageUrl: string | null;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  priceCents: number;
  compareAtCents: number | null;
  discountPercent: number;
  currency: string;
  sku: string | null;
  stockQuantity: number;
  category: string | null;
  categoryId: string | null;
  sellerName: string;
  ratingAvg: number;
  ratingCount: number;
  soldCount: number;
  freeShipping: boolean;
  isFlashDeal: boolean;
  flashEndsAt: string | null;
  imageUrl: string | null;
  images: string[];
  tags: string[];
  isActive: boolean;
}

export interface Review {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  createdAt: string;
  userName: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface ProductsResponse {
  products: Product[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ProductFilters {
  page?: number;
  limit?: number;
  category?: string;
  search?: string;
  sort?: string;
  minPrice?: number;
  maxPrice?: number;
  freeShipping?: boolean;
  flashDeal?: boolean;
  minRating?: number;
}

export interface OrderItem {
  id: string;
  productId?: string;
  productName: string;
  productImage: string | null;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
}

export interface Order {
  id: string;
  status: string;
  paymentStatus: string;
  subtotalCents: number;
  taxCents: number;
  shippingCents: number;
  discountCents: number;
  totalCents: number;
  currency: string;
  trackingNumber: string | null;
  paidAt: string | null;
  createdAt: string;
  items: OrderItem[];
}

export interface CheckoutResponse {
  orderId: string;
  clientSecret: string;
  demoMode: boolean;
  stripeEnabled: boolean;
  amounts: {
    subtotalCents: number;
    taxCents: number;
    shippingCents: number;
    totalCents: number;
  };
}

export interface PaymentIntentResponse {
  clientSecret: string;
  orderId: string;
}
