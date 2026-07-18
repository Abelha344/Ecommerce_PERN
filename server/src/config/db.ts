import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: env.databaseUrl,
  // Prefer a pooled connection string (Neon/Supabase pooler) in production.
  // Keep the pool tiny — each Vercel serverless instance can open its own pool.
  max: env.nodeEnv === 'production' ? 2 : 10,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 10_000,
  ssl: env.nodeEnv === 'production' ? { rejectUnauthorized: true } : undefined,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error', err);
});

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params?: unknown[]
) {
  return pool.query<T>(text, params);
}
