import pino from 'pino';
import { env, isProd, isTest } from './env.js';

/**
 * Structured logger. Pretty-prints in dev, silent in test, JSON in prod
 * (ready for log aggregation / Sentry breadcrumbs).
 */
export const logger = pino({
  level: isTest ? 'silent' : isProd ? 'info' : 'debug',
  transport: isProd
    ? undefined
    : {
        target: 'pino/file',
        options: { destination: 1 }, // stdout; swap for pino-pretty locally if desired
      },
  base: { env: env.NODE_ENV },
});
