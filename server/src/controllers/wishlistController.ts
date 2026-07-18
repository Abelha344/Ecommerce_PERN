import type { Response } from 'express';
import { query } from '../config/db.js';
import { mapProduct } from '../utils/mappers.js';
import type { AuthRequest } from '../middleware/auth.js';

export async function getWishlist(req: AuthRequest, res: Response) {
  const result = await query(
    `SELECT p.* FROM wishlists w
     JOIN products p ON p.id = w.product_id
     WHERE w.user_id = $1 AND p.is_active = TRUE
     ORDER BY w.created_at DESC`,
    [req.user!.userId]
  );
  return res.json({ products: result.rows.map((r) => mapProduct(r as Record<string, unknown>)) });
}

export async function addToWishlist(req: AuthRequest, res: Response) {
  const { productId } = req.body;
  if (!productId) return res.status(400).json({ message: 'productId required' });

  await query(
    `INSERT INTO wishlists (user_id, product_id) VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [req.user!.userId, productId]
  );
  return res.status(201).json({ message: 'Added to wishlist' });
}

export async function removeFromWishlist(req: AuthRequest, res: Response) {
  const { productId } = req.params;
  await query('DELETE FROM wishlists WHERE user_id = $1 AND product_id = $2', [
    req.user!.userId,
    productId,
  ]);
  return res.json({ message: 'Removed from wishlist' });
}

export async function getWishlistIds(req: AuthRequest, res: Response) {
  const result = await query('SELECT product_id FROM wishlists WHERE user_id = $1', [
    req.user!.userId,
  ]);
  return res.json({ productIds: result.rows.map((r) => r.product_id) });
}
