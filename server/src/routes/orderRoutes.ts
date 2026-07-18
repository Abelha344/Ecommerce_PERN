import { Router } from 'express';
import {
  createCheckout,
  confirmDemoPayment,
  listMyOrders,
  getOrder,
} from '../controllers/orderController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.post('/checkout', createCheckout);
router.post('/confirm-demo', confirmDemoPayment);
router.get('/', listMyOrders);
router.get('/:id', getOrder);

export default router;
