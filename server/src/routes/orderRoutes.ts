import { Router } from 'express';
import {
  createCheckout,
  confirmDemoPayment,
  confirmStripePayment,
  listMyOrders,
  getOrder,
} from '../controllers/orderController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.post('/checkout', createCheckout);
router.post('/confirm-demo', confirmDemoPayment);
router.post('/confirm-stripe', confirmStripePayment);
router.get('/', listMyOrders);
router.get('/:id', getOrder);

export default router;
