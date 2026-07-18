export function mapUser(row: Record<string, unknown> | undefined) {
  if (!row) throw new Error('User row missing');
  return {
    id: row.id,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    role: row.role,
    phone: row.phone ?? null,
    avatarUrl: row.avatar_url ?? null,
  };
}

export function mapProduct(row: Record<string, unknown>) {
  const priceCents = Number(row.price_cents);
  const compareAt = row.compare_at_cents != null ? Number(row.compare_at_cents) : null;
  const discountPercent =
    compareAt && compareAt > priceCents
      ? Math.round(((compareAt - priceCents) / compareAt) * 100)
      : 0;

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description ?? null,
    priceCents,
    compareAtCents: compareAt,
    discountPercent,
    currency: row.currency,
    sku: row.sku ?? null,
    stockQuantity: Number(row.stock_quantity),
    category: row.category ?? null,
    categoryId: row.category_id ?? null,
    sellerName: row.seller_name,
    ratingAvg: Number(row.rating_avg),
    ratingCount: Number(row.rating_count),
    soldCount: Number(row.sold_count),
    freeShipping: Boolean(row.free_shipping),
    isFlashDeal: Boolean(row.is_flash_deal),
    flashEndsAt: row.flash_ends_at ?? null,
    imageUrl: row.image_url ?? null,
    images: Array.isArray(row.images) ? row.images : [],
    tags: Array.isArray(row.tags) ? row.tags : [],
    isActive: Boolean(row.is_active),
  };
}

export function mapOrder(row: Record<string, unknown>) {
  return {
    id: row.id,
    userId: row.user_id,
    status: row.status,
    paymentStatus: row.payment_status,
    subtotalCents: Number(row.subtotal_cents),
    taxCents: Number(row.tax_cents),
    shippingCents: Number(row.shipping_cents),
    discountCents: Number(row.discount_cents ?? 0),
    totalCents: Number(row.total_cents),
    currency: row.currency,
    shippingAddress: row.shipping_address,
    trackingNumber: row.tracking_number ?? null,
    paidAt: row.paid_at ?? null,
    createdAt: row.created_at,
  };
}

export function formatCents(cents: number, currency = 'usd'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}
