import type { Response } from 'express';
import { pool, query } from '../config/db.js';
import { createPaymentIntent, isStripeEnabled, stripe } from '../services/stripeService.js';
import { mapOrder } from '../utils/mappers.js';
import type { AuthRequest } from '../middleware/auth.js';

interface CartLine {
  productId: string;
  quantity: number;
}

export async function createCheckout(req: AuthRequest, res: Response) {
  const { items, shippingAddress } = req.body as {
    items: CartLine[];
    shippingAddress?: Record<string, string>;
  };

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Cart is empty' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let subtotal = 0;
    let allFreeShipping = true;
    const lineItems: Array<{
      product: Record<string, unknown>;
      quantity: number;
      lineTotal: number;
    }> = [];

    for (const item of items) {
      const qty = Math.max(1, Math.min(99, Number(item.quantity) || 1));
      const result = await client.query(
        'SELECT * FROM products WHERE id = $1 AND is_active = TRUE FOR UPDATE',
        [item.productId]
      );
      if (result.rows.length === 0) {
        throw Object.assign(new Error(`Product not found: ${item.productId}`), { status: 400 });
      }
      const product = result.rows[0];
      if (product.stock_quantity < qty) {
        throw Object.assign(new Error(`Insufficient stock for ${product.name}`), { status: 400 });
      }
      const lineTotal = product.price_cents * qty;
      subtotal += lineTotal;
      if (!product.free_shipping) allFreeShipping = false;
      lineItems.push({ product, quantity: qty, lineTotal });
    }

    const shippingCents = allFreeShipping || subtotal >= 5000 ? 0 : 499;
    const taxCents = Math.round(subtotal * 0.08);
    const totalCents = subtotal + shippingCents + taxCents;

    const orderResult = await client.query(
      `INSERT INTO orders (
         user_id, status, payment_status, subtotal_cents, tax_cents,
         shipping_cents, total_cents, shipping_address
       ) VALUES ($1, 'pending', 'requires_payment', $2, $3, $4, $5, $6)
       RETURNING *`,
      [req.user!.userId, subtotal, taxCents, shippingCents, totalCents, shippingAddress || null]
    );
    const order = orderResult.rows[0];

    for (const line of lineItems) {
      await client.query(
        `INSERT INTO order_items (
           order_id, product_id, product_name, product_sku, product_image,
           unit_price_cents, quantity, line_total_cents
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          order.id,
          line.product.id,
          line.product.name,
          line.product.sku,
          line.product.image_url,
          line.product.price_cents,
          line.quantity,
          line.lineTotal,
        ]
      );
      await client.query(
        'UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2',
        [line.quantity, line.product.id]
      );
    }

    const intent = await createPaymentIntent({
      amountCents: totalCents,
      currency: 'usd',
      metadata: { orderId: order.id, userId: req.user!.userId },
    });

    await client.query(
      `UPDATE orders SET stripe_payment_intent_id = $1, stripe_client_secret = $2 WHERE id = $3`,
      [intent.id, intent.client_secret, order.id]
    );

    await client.query('COMMIT');

    return res.status(201).json({
      orderId: order.id,
      clientSecret: intent.client_secret,
      demoMode: intent.demo,
      stripeEnabled: isStripeEnabled(),
      amounts: {
        subtotalCents: subtotal,
        taxCents,
        shippingCents,
        totalCents,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    const status = (err as { status?: number }).status || 500;
    const message = err instanceof Error ? err.message : 'Checkout failed';
    return res.status(status).json({ message });
  } finally {
    client.release();
  }
}

async function markOrderPaid(orderId: string) {
  await query(
    `UPDATE orders SET
       status = 'paid',
       payment_status = 'succeeded',
       paid_at = NOW()
     WHERE id = $1`,
    [orderId]
  );

  const items = await query('SELECT product_id, quantity FROM order_items WHERE order_id = $1', [
    orderId,
  ]);
  for (const item of items.rows) {
    if (item.product_id) {
      await query(
        'UPDATE products SET sold_count = sold_count + $1 WHERE id = $2',
        [item.quantity, item.product_id]
      );
    }
  }
}

export async function confirmDemoPayment(req: AuthRequest, res: Response) {
  const { orderId } = req.body;
  if (!orderId) return res.status(400).json({ message: 'orderId required' });

  const orderResult = await query(
    'SELECT * FROM orders WHERE id = $1 AND user_id = $2',
    [orderId, req.user!.userId]
  );
  if (orderResult.rows.length === 0) {
    return res.status(404).json({ message: 'Order not found' });
  }

  const order = orderResult.rows[0]!;
  if (!String(order.stripe_payment_intent_id || '').startsWith('pi_demo_')) {
    return res.status(400).json({ message: 'Not a demo order — use Stripe Elements' });
  }

  await markOrderPaid(orderId);
  return res.json({ message: 'Payment confirmed', orderId });
}

export async function confirmStripePayment(req: AuthRequest, res: Response) {
  const { orderId } = req.body as { orderId?: string };
  if (!orderId) return res.status(400).json({ message: 'orderId required' });
  if (!isStripeEnabled()) {
    return res.status(400).json({ message: 'Stripe is not configured' });
  }

  const orderResult = await query(
    'SELECT * FROM orders WHERE id = $1 AND user_id = $2',
    [orderId, req.user!.userId]
  );
  if (orderResult.rows.length === 0) {
    return res.status(404).json({ message: 'Order not found' });
  }

  const order = orderResult.rows[0]!;
  const paymentIntentId = String(order.stripe_payment_intent_id || '');
  if (!paymentIntentId || paymentIntentId.startsWith('pi_demo_')) {
    return res.status(400).json({ message: 'Not a Stripe order' });
  }

  if (order.payment_status === 'succeeded') {
    return res.json({ message: 'Payment already confirmed', orderId });
  }

  const intent = await stripe!.paymentIntents.retrieve(paymentIntentId);
  if (intent.status !== 'succeeded') {
    return res.status(400).json({
      message: `Payment not completed (status: ${intent.status})`,
    });
  }

  await markOrderPaid(orderId);
  return res.json({ message: 'Payment confirmed', orderId });
}

export async function listMyOrders(req: AuthRequest, res: Response) {
  const ordersResult = await query(
    `SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`,
    [req.user!.userId]
  );

  const orders = [];
  for (const row of ordersResult.rows) {
    const items = await query('SELECT * FROM order_items WHERE order_id = $1', [row.id]);
    orders.push({
      ...mapOrder(row as Record<string, unknown>),
      items: items.rows.map((i) => ({
        id: i.id,
        productId: i.product_id,
        productName: i.product_name,
        productImage: i.product_image,
        unitPriceCents: Number(i.unit_price_cents),
        quantity: i.quantity,
        lineTotalCents: Number(i.line_total_cents),
      })),
    });
  }

  return res.json({ orders });
}

export async function getOrder(req: AuthRequest, res: Response) {
  const result = await query('SELECT * FROM orders WHERE id = $1 AND user_id = $2', [
    req.params.id,
    req.user!.userId,
  ]);
  if (result.rows.length === 0) {
    return res.status(404).json({ message: 'Order not found' });
  }
  const items = await query('SELECT * FROM order_items WHERE order_id = $1', [req.params.id]);
  return res.json({
    order: {
      ...mapOrder(result.rows[0] as Record<string, unknown>),
      items: items.rows.map((i) => ({
        id: i.id,
        productName: i.product_name,
        productImage: i.product_image,
        unitPriceCents: Number(i.unit_price_cents),
        quantity: i.quantity,
        lineTotalCents: Number(i.line_total_cents),
      })),
    },
  });
}
