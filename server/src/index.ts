import app from './app.js';
import { env } from './config/env.js';

// Local / traditional Node hosting only. On Vercel, api/index.ts exports `app` as a serverless handler.
if (!process.env.VERCEL) {
  app.listen(env.port, () => {
    console.log(`Server listening on http://localhost:${env.port}`);
  });
}

export default app;
