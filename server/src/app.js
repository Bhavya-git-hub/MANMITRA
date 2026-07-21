import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';

import { env, isProd, isTest } from './config/env.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { notFoundHandler, errorHandler } from './middleware/error.js';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import chatRoutes, { getSos } from './routes/chat.routes.js';
import screeningRoutes from './routes/screening.routes.js';
import resourceRoutes from './routes/resource.routes.js';
import bookingRoutes from './routes/booking.routes.js';
import forumRoutes from './routes/forum.routes.js';
import moodRoutes from './routes/mood.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';

/**
 * Build the Express app. Kept separate from server.js so tests can import the
 * app without opening a port.
 */
export function createApp() {
  const app = express();

  app.set('trust proxy', 1); // correct client IPs behind Render/Vercel proxies

  // Security + platform middleware.
  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_URL.split(',').map((s) => s.trim()),
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  if (!isTest) app.use(morgan(isProd ? 'combined' : 'dev'));

  app.use(apiLimiter);

  // Routes.
  app.get('/', (req, res) => res.json({ name: 'MannMitra API', version: '0.1.0' }));
  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/chat', chatRoutes);
  app.use('/api/screening', screeningRoutes);
  app.use('/api/resources', resourceRoutes);
  app.use('/api/booking', bookingRoutes);
  app.use('/api/forum', forumRoutes);
  app.use('/api/mood', moodRoutes);
  app.use('/api/admin/analytics', analyticsRoutes);
  // Always-available crisis resources — no auth, no LLM, no DB, so it works
  // even if everything else is degraded.
  app.get('/api/sos', getSos);
  // Feature routers are mounted here as they are built (booking, mood, forum, …).

  // Error handling (must be last).
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
