import type { Response } from 'express';
import { query } from '../config/db.js';
import { mapProduct } from '../utils/mappers.js';
import type { AuthRequest } from '../middleware/auth.js';

export async function listProducts(req: AuthRequest, res: Response) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 12));
  const offset = (page - 1) * limit;
  const category = (req.query.category as string) || '';
  const search = (req.query.search as string) || '';
  const sort = (req.query.sort as string) || 'popular';
  const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
  const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
  const freeShipping = req.query.freeShipping === 'true';
  const flashDeal = req.query.flashDeal === 'true';
  const minRating = req.query.minRating ? Number(req.query.minRating) : null;

  const conditions: string[] = ['is_active = TRUE'];
  const params: unknown[] = [];
  let i = 1;

  if (category) {
    conditions.push(`(category = $${i} OR category_id::text = $${i})`);
    params.push(category);
    i++;
  }
  if (search) {
    conditions.push(
      `(to_tsvector('english', coalesce(name,'') || ' ' || coalesce(description,'') || ' ' || coalesce(seller_name,'')) @@ plainto_tsquery('english', $${i}) OR name ILIKE $${i + 1})`
    );
    params.push(search, `%${search}%`);
    i += 2;
  }
  if (minPrice != null && !Number.isNaN(minPrice)) {
    conditions.push(`price_cents >= $${i}`);
    params.push(Math.round(minPrice * 100));
    i++;
  }
  if (maxPrice != null && !Number.isNaN(maxPrice)) {
    conditions.push(`price_cents <= $${i}`);
    params.push(Math.round(maxPrice * 100));
    i++;
  }
  if (freeShipping) conditions.push('free_shipping = TRUE');
  if (flashDeal) conditions.push('is_flash_deal = TRUE');
  if (minRating != null && !Number.isNaN(minRating)) {
    conditions.push(`rating_avg >= $${i}`);
    params.push(minRating);
    i++;
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const orderBy =
    sort === 'price_asc'
      ? 'price_cents ASC'
      : sort === 'price_desc'
        ? 'price_cents DESC'
        : sort === 'newest'
          ? 'created_at DESC'
          : sort === 'rating'
            ? 'rating_avg DESC, rating_count DESC'
            : 'sold_count DESC, rating_avg DESC';

  const countResult = await query(`SELECT COUNT(*)::int AS total FROM products ${where}`, params);
  const total = (countResult.rows[0]?.total as number) ?? 0;

  const dataResult = await query(
    `SELECT * FROM products ${where} ORDER BY ${orderBy} LIMIT $${i} OFFSET $${i + 1}`,
    [...params, limit, offset]
  );

  return res.json({
    products: dataResult.rows.map((r) => mapProduct(r as Record<string, unknown>)),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  });
}

export async function getProductBySlug(req: AuthRequest, res: Response) {
  const { slug } = req.params;
  const result = await query('SELECT * FROM products WHERE slug = $1 AND is_active = TRUE', [slug]);
  if (result.rows.length === 0) {
    return res.status(404).json({ message: 'Product not found' });
  }
  return res.json({ product: mapProduct(result.rows[0] as Record<string, unknown>) });
}

export async function listCategories(_req: AuthRequest, res: Response) {
  const result = await query('SELECT * FROM categories ORDER BY sort_order ASC');
  return res.json({
    categories: result.rows.map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      icon: r.icon,
      imageUrl: r.image_url,
    })),
  });
}

export async function listReviews(req: AuthRequest, res: Response) {
  const { slug } = req.params;
  const product = await query('SELECT id FROM products WHERE slug = $1', [slug]);
  if (product.rows.length === 0) {
    return res.status(404).json({ message: 'Product not found' });
  }

  const productId = product.rows[0]!.id;
  const result = await query(
    `SELECT r.*, u.first_name, u.last_name
     FROM product_reviews r
     JOIN users u ON u.id = r.user_id
     WHERE r.product_id = $1
     ORDER BY r.created_at DESC
     LIMIT 50`,
    [productId]
  );

  return res.json({
    reviews: result.rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      body: r.body,
      createdAt: r.created_at,
      userName: `${r.first_name} ${(r.last_name as string).charAt(0)}.`,
    })),
  });
}

export async function createReview(req: AuthRequest, res: Response) {
  const { slug } = req.params;
  const { rating, title, body } = req.body;

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'Rating must be 1–5' });
  }

  const product = await query('SELECT id FROM products WHERE slug = $1', [slug]);
  if (product.rows.length === 0) {
    return res.status(404).json({ message: 'Product not found' });
  }

  try {
    const result = await query(
      `INSERT INTO product_reviews (product_id, user_id, rating, title, body)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (product_id, user_id)
       DO UPDATE SET rating = EXCLUDED.rating, title = EXCLUDED.title, body = EXCLUDED.body
       RETURNING *`,
      [product.rows[0]!.id, req.user!.userId, rating, title || null, body || null]
    );
    return res.status(201).json({ review: result.rows[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to save review' });
  }
}
