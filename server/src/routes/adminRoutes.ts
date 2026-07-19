import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import {
  adminListProducts,
  adminCreateProduct,
  adminUpdateProduct,
  adminDeleteProduct,
  adminListUsers,
  adminUpdateUserRole,
  adminAnalyticsOverview,
  adminAnalyticsSales,
} from '../controllers/adminController.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/products', adminListProducts);
router.post('/products', adminCreateProduct);
router.put('/products/:id', adminUpdateProduct);
router.delete('/products/:id', adminDeleteProduct);

router.get('/users', adminListUsers);
router.patch('/users/:id/role', adminUpdateUserRole);

router.get('/analytics/overview', adminAnalyticsOverview);
router.get('/analytics/sales', adminAnalyticsSales);

export default router;
