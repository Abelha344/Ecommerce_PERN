import { body } from 'express-validator';
import { query } from '../config/db.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { signToken } from '../utils/jwt.js';
import { mapUser } from '../utils/mappers.js';
import type { AuthRequest } from '../middleware/auth.js';
import type { Response } from 'express';

export const registerValidators = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('firstName').trim().notEmpty().withMessage('First name required'),
  body('lastName').trim().notEmpty().withMessage('Last name required'),
];

export const loginValidators = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
];

export async function register(req: AuthRequest, res: Response) {
  const { email, password, firstName, lastName } = req.body;

  const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    return res.status(409).json({ message: 'Email already registered' });
  }

  const passwordHash = await hashPassword(password);
  const result = await query(
    `INSERT INTO users (email, password_hash, first_name, last_name)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [email, passwordHash, firstName, lastName]
  );

  const user = mapUser(result.rows[0] as Record<string, unknown>);
  const token = signToken({
    userId: user.id as string,
    email: user.email as string,
    role: user.role as string,
  });

  return res.status(201).json({ user, token });
}

export async function login(req: AuthRequest, res: Response) {
  const { email, password } = req.body;

  const result = await query('SELECT * FROM users WHERE email = $1 AND is_active = TRUE', [email]);
  if (result.rows.length === 0) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const row = result.rows[0]!;
  const ok = await comparePassword(password, row.password_hash as string);
  if (!ok) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const user = mapUser(row as Record<string, unknown>);
  const token = signToken({
    userId: user.id as string,
    email: user.email as string,
    role: user.role as string,
  });

  return res.json({ user, token });
}

export async function me(req: AuthRequest, res: Response) {
  const result = await query('SELECT * FROM users WHERE id = $1', [req.user!.userId]);
  if (result.rows.length === 0) {
    return res.status(404).json({ message: 'User not found' });
  }
  return res.json({ user: mapUser(result.rows[0] as Record<string, unknown>) });
}
