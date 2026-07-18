import { Router } from 'express';
import {
  register,
  login,
  me,
  registerValidators,
  loginValidators,
} from '../controllers/authController.js';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/register', registerValidators, validate, register);
router.post('/login', loginValidators, validate, login);
router.get('/me', requireAuth, me);

export default router;
