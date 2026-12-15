import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { initDatabase, markStaleSessionsInterrupted } from './server/db.ts';
import { syncOfficialNotifications } from './server/notifications.ts';
import { registerAdminRoutes } from './server/routesAdmin.ts';
import { registerPublicRoutes } from './server/routesPublic.ts';

async function startServer() {
  initDatabase();

  const app = express();
  app.set('trust proxy', 1);

  // Security headers (frame-safe for AI Studio iframe preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '6mb' }));
  app.use(express.urlencoded({ extended: true, limit: '6mb' }));

  registerPublicRoutes(app);
  registerAdminRoutes(app);

  // Periodic maintenance: mark stale sessions as interrupted every 2 minutes
  setInterval(() => {
    markStaleSessionsInterrupted();
  }, 120_000);

  // Periodic official government RSS sync every 6 hours (respectful interval)
  setInterval(() => {
    syncOfficialNotifications().catch(() => {});
  }, 6 * 60 * 60 * 1000);

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`All-in-One Smart Tools server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
