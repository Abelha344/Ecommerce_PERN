/**
 * Vercel serverless entry for the Express API.
 *
 * Build order (see root package.json `vercel-build`):
 *   1. `tsc` compiles server/src → server/dist (app.js, index.js, …)
 *   2. Vite builds the React SPA → client/dist
 *   3. Vercel bundles this file and follows the import into server/dist
 *
 * Rewrites in vercel.json send every /api/* request here.
 */
import app from '../server/dist/app.js';

export default app;
