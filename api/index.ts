/**
 * Vercel serverless entry for the Express API.
 *
 * Import the TypeScript source (not server/dist). Vercel’s Node runtime
 * bundles this graph into one function. Importing pre-built ESM from
 * server/dist caused ERR_REQUIRE_ESM because the function wrapper used
 * CommonJS require() against "type": "module" output.
 *
 * Rewrites in vercel.json send every /api/* request here.
 */
import app from '../server/src/app.js';

export default app;
