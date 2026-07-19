import type { Response } from 'express';
import { query } from '../config/db.js';
import { mapProduct, mapUser } from '../utils/mappers.js';
import type { AuthRequest } from '../middleware/auth.js';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 200);
}

function dollarsToCents(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  if (Number.isNaN(n) || n < 0) return null;
  return Math.round(n * 100);
}

export async function adminListProducts(req: AuthRequest, res: Response) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const offset = (page - 1) * limit;
  const search = (req.query.search as string) || '';
  const includeInactive = req.query.includeInactive !== 'false';

  const conditions: string[] = [];
  const params: unknown[] = [];
  let i = 1;

  if (!includeInactive) {
    conditions.push('is_active = TRUE');
  }
  if (search) {
    conditions.push(`(name ILIKE $${i} OR sku ILIKE $${i} OR category ILIKE $${i})`);
    params.push(`%${search}%`);
    i++;
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const countResult = await query(`SELECT COUNT(*)::int AS total FROM products ${where}`, params);
  const total = (countResult.rows[0]?.total as number) ?? 0;

  const dataResult = await query(
    `SELECT * FROM products ${where} ORDER BY updated_at DESC LIMIT $${i} OFFSET $${i + 1}`,
    [...params, limit, offset]
  );

  return res.json({
    products: dataResult.rows.map((r) => mapProduct(r as Record<string, unknown>)),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit) || 1,
  });
}

export async function adminCreateProduct(req: AuthRequest, res: Response) {
  const {
    name,
    slug,
    description,
    price,
    compareAtPrice,
    sku,
    stockQuantity,
    category,
    sellerName,
    imageUrl,
    freeShipping,
    isFlashDeal,
    isActive,
  } = req.body;

  if (!name || typeof name !== 'string') {
    return res.status(400).json({ message: 'Product name is required' });
  }

  const priceCents = dollarsToCents(price);
  if (priceCents == null || priceCents <= 0) {
    return res.status(400).json({ message: 'Valid price is required' });
  }

  const compareAtCents = dollarsToCents(compareAtPrice);
  const productSlug = (slug && String(slug).trim()) || slugify(name);
  const stock = Math.max(0, Number(stockQuantity) || 0);

  try {
    const result = await query(
      `INSERT INTO products (
         name, slug, description, price_cents, compare_at_cents, sku,
         stock_quantity, category, seller_name, image_url,
         free_shipping, is_flash_deal, is_active
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING *`,
      [
        name.trim(),
        productSlug,
        description || null,
        priceCents,
        compareAtCents,
        sku || null,
        stock,
        category || null,
        sellerName || 'ShopHub Official',
        imageUrl || null,
        Boolean(freeShipping),
        Boolean(isFlashDeal),
        isActive === undefined ? true : Boolean(isActive),
      ]
    );
    return res.status(201).json({ product: mapProduct(result.rows[0] as Record<string, unknown>) });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Create failed';
    if (message.includes('unique') || message.includes('duplicate')) {
      return res.status(409).json({ message: 'Slug or SKU already exists' });
    }
    return res.status(500).json({ message });
  }
}

export async function adminUpdateProduct(req: AuthRequest, res: Response) {
  const { id } = req.params;
  const existing = await query('SELECT * FROM products WHERE id = $1', [id]);
  if (existing.rows.length === 0) {
    return res.status(404).json({ message: 'Product not found' });
  }

  const current = existing.rows[0]!;
  const body = req.body;

  const name = body.name !== undefined ? String(body.name).trim() : (current.name as string);
  const slug =
    body.slug !== undefined
      ? String(body.slug).trim() || slugify(name)
      : (current.slug as string);
  const priceCents =
    body.price !== undefined ? dollarsToCents(body.price) : Number(current.price_cents);
  if (priceCents == null || priceCents <= 0) {
    return res.status(400).json({ message: 'Valid price is required' });
  }

  const compareAtCents =
    body.compareAtPrice !== undefined
      ? dollarsToCents(body.compareAtPrice)
      : current.compare_at_cents != null
        ? Number(current.compare_at_cents)
        : null;

  try {
    const result = await query(
      `UPDATE products SET
         name = $1,
         slug = $2,
         description = $3,
         price_cents = $4,
         compare_at_cents = $5,
         sku = $6,
         stock_quantity = $7,
         category = $8,
         seller_name = $9,
         image_url = $10,
         free_shipping = $11,
         is_flash_deal = $12,
         is_active = $13,
         updated_at = NOW()
       WHERE id = $14
       RETURNING *`,
      [
        name,
        slug,
        body.description !== undefined ? body.description || null : current.description,
        priceCents,
        compareAtCents,
        body.sku !== undefined ? body.sku || null : current.sku,
        body.stockQuantity !== undefined
          ? Math.max(0, Number(body.stockQuantity) || 0)
          : Number(current.stock_quantity),
        body.category !== undefined ? body.category || null : current.category,
        body.sellerName !== undefined
          ? body.sellerName || 'ShopHub Official'
          : current.seller_name,
        body.imageUrl !== undefined ? body.imageUrl || null : current.image_url,
        body.freeShipping !== undefined ? Boolean(body.freeShipping) : Boolean(current.free_shipping),
        body.isFlashDeal !== undefined ? Boolean(body.isFlashDeal) : Boolean(current.is_flash_deal),
        body.isActive !== undefined ? Boolean(body.isActive) : Boolean(current.is_active),
        id,
      ]
    );
    return res.json({ product: mapProduct(result.rows[0] as Record<string, unknown>) });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Update failed';
    if (message.includes('unique') || message.includes('duplicate')) {
      return res.status(409).json({ message: 'Slug or SKU already exists' });
    }
    return res.status(500).json({ message });
  }
}

export async function adminDeleteProduct(req: AuthRequest, res: Response) {
  const { id } = req.params;
  const hard = req.query.hard === 'true';

  if (hard) {
    const result = await query('DELETE FROM products WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }
    return res.json({ message: 'Product permanently deleted', id });
  }

  const result = await query(
    `UPDATE products SET is_active = FALSE, updated_at = NOW() WHERE id = $1 RETURNING *`,
    [id]
  );
  if (result.rows.length === 0) {
    return res.status(404).json({ message: 'Product not found' });
  }
  return res.json({
    message: 'Product deactivated',
    product: mapProduct(result.rows[0] as Record<string, unknown>),
  });
}

export async function adminListUsers(req: AuthRequest, res: Response) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const offset = (page - 1) * limit;
  const search = (req.query.search as string) || '';

  const params: unknown[] = [];
  let where = '';
  if (search) {
    where = `WHERE email ILIKE $1 OR first_name ILIKE $1 OR last_name ILIKE $1`;
    params.push(`%${search}%`);
  }

  const countResult = await query(`SELECT COUNT(*)::int AS total FROM users ${where}`, params);
  const total = (countResult.rows[0]?.total as number) ?? 0;

  const dataResult = await query(
    `SELECT id, email, first_name, last_name, role, phone, avatar_url, is_active, created_at
     FROM users ${where}
     ORDER BY created_at DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  return res.json({
    users: dataResult.rows.map((r) => ({
      ...mapUser(r as Record<string, unknown>),
      isActive: Boolean(r.is_active),
      createdAt: r.created_at,
    })),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit) || 1,
  });
}

export async function adminUpdateUserRole(req: AuthRequest, res: Response) {
  const { id } = req.params;
  const { role } = req.body as { role?: string };

  if (role !== 'customer' && role !== 'admin') {
    return res.status(400).json({ message: 'Role must be customer or admin' });
  }

  if (id === req.user!.userId && role !== 'admin') {
    return res.status(400).json({ message: 'You cannot remove your own admin role' });
  }

  const result = await query(
    `UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
    [role, id]
  );
  if (result.rows.length === 0) {
    return res.status(404).json({ message: 'User not found' });
  }

  return res.json({ user: mapUser(result.rows[0] as Record<string, unknown>) });
}

function parseDateRange(req: AuthRequest) {
  const to = req.query.to ? new Date(String(req.query.to)) : new Date();
  const from = req.query.from
    ? new Date(String(req.query.from))
    : new Date(to.getTime() - 29 * 24 * 60 * 60 * 1000);

  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    return null;
  }
  // inclusive end of day
  const toEnd = new Date(to);
  toEnd.setHours(23, 59, 59, 999);
  return { from, to: toEnd };
}

export async function adminAnalyticsOverview(req: AuthRequest, res: Response) {
  const range = parseDateRange(req);
  if (!range) {
    return res.status(400).json({ message: 'Invalid from/to date' });
  }
  const { from, to } = range;

  const [sales, orders, customers, products, topProducts, recentOrders] = await Promise.all([
    query(
      `SELECT
         COALESCE(SUM(total_cents), 0)::bigint AS revenue_cents,
         COUNT(*)::int AS paid_orders
       FROM orders
       WHERE payment_status = 'succeeded'
         AND COALESCE(paid_at, created_at) BETWEEN $1 AND $2`,
      [from.toISOString(), to.toISOString()]
    ),
    query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
         COUNT(*) FILTER (WHERE payment_status = 'succeeded')::int AS paid,
         COUNT(*) FILTER (WHERE status IN ('cancelled', 'refunded'))::int AS cancelled,
         COUNT(*)::int AS total
       FROM orders
       WHERE created_at BETWEEN $1 AND $2`,
      [from.toISOString(), to.toISOString()]
    ),
    query(
      `SELECT COUNT(*)::int AS total FROM users WHERE role = 'customer' AND created_at BETWEEN $1 AND $2`,
      [from.toISOString(), to.toISOString()]
    ),
    query(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE is_active)::int AS active,
         COUNT(*) FILTER (WHERE stock_quantity = 0)::int AS out_of_stock
       FROM products`
    ),
    query(
      `SELECT
         oi.product_name,
         oi.product_id,
         SUM(oi.quantity)::int AS units_sold,
         SUM(oi.line_total_cents)::bigint AS revenue_cents
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE o.payment_status = 'succeeded'
         AND COALESCE(o.paid_at, o.created_at) BETWEEN $1 AND $2
       GROUP BY oi.product_name, oi.product_id
       ORDER BY units_sold DESC
       LIMIT 8`,
      [from.toISOString(), to.toISOString()]
    ),
    query(
      `SELECT id, status, payment_status, total_cents, currency, created_at, paid_at
       FROM orders
       ORDER BY created_at DESC
       LIMIT 8`
    ),
  ]);

  const salesRow = sales.rows[0]!;
  const ordersRow = orders.rows[0]!;
  const productsRow = products.rows[0]!;

  return res.json({
    range: { from: from.toISOString(), to: to.toISOString() },
    kpis: {
      revenueCents: Number(salesRow.revenue_cents),
      paidOrders: Number(salesRow.paid_orders),
      averageOrderValueCents:
        Number(salesRow.paid_orders) > 0
          ? Math.round(Number(salesRow.revenue_cents) / Number(salesRow.paid_orders))
          : 0,
      newCustomers: Number(customers.rows[0]?.total ?? 0),
      pendingOrders: Number(ordersRow.pending),
      paidOrdersInRange: Number(ordersRow.paid),
      cancelledOrders: Number(ordersRow.cancelled),
      totalOrders: Number(ordersRow.total),
      totalProducts: Number(productsRow.total),
      activeProducts: Number(productsRow.active),
      outOfStock: Number(productsRow.out_of_stock),
    },
    topProducts: topProducts.rows.map((r) => ({
      productId: r.product_id,
      productName: r.product_name,
      unitsSold: Number(r.units_sold),
      revenueCents: Number(r.revenue_cents),
    })),
    recentOrders: recentOrders.rows.map((r) => ({
      id: r.id,
      status: r.status,
      paymentStatus: r.payment_status,
      totalCents: Number(r.total_cents),
      currency: r.currency,
      createdAt: r.created_at,
      paidAt: r.paid_at,
    })),
  });
}

export async function adminAnalyticsSales(req: AuthRequest, res: Response) {
  const range = parseDateRange(req);
  if (!range) {
    return res.status(400).json({ message: 'Invalid from/to date' });
  }
  const { from, to } = range;

  const result = await query(
    `SELECT
       DATE(COALESCE(paid_at, created_at)) AS day,
       COUNT(*)::int AS orders,
       COALESCE(SUM(total_cents), 0)::bigint AS revenue_cents
     FROM orders
     WHERE payment_status = 'succeeded'
       AND COALESCE(paid_at, created_at) BETWEEN $1 AND $2
     GROUP BY DATE(COALESCE(paid_at, created_at))
     ORDER BY day ASC`,
    [from.toISOString(), to.toISOString()]
  );

  // Fill missing days with zeros for a continuous chart
  const byDay = new Map(
    result.rows.map((r) => [
      String(r.day).slice(0, 10),
      { orders: Number(r.orders), revenueCents: Number(r.revenue_cents) },
    ])
  );

  const series: Array<{ date: string; orders: number; revenueCents: number }> = [];
  const cursor = new Date(from);
  cursor.setHours(0, 0, 0, 0);
  const end = new Date(to);
  end.setHours(0, 0, 0, 0);

  while (cursor <= end) {
    const key = cursor.toISOString().slice(0, 10);
    const point = byDay.get(key) || { orders: 0, revenueCents: 0 };
    series.push({ date: key, ...point });
    cursor.setDate(cursor.getDate() + 1);
  }

  return res.json({ range: { from: from.toISOString(), to: to.toISOString() }, series });
}
