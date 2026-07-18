import { Router } from 'express';
import {
  listProducts,
  getProductBySlug,
  listCategories,
  listReviews,
  createReview,
} from '../controllers/productController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', listProducts);
router.get('/categories', listCategories);
router.get('/:slug', getProductBySlug);
router.get('/:slug/reviews', listReviews);
router.post('/:slug/reviews', requireAuth, createReview);

export default router;
