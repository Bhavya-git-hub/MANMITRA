import { Router } from 'express';
import mongoose from 'mongoose';

const router = Router();

/** Liveness/readiness probe — used by Render/uptime checks and the client. */
router.get('/', (req, res) => {
  const dbState = mongoose.connection.readyState; // 1 = connected
  res.json({
    status: 'ok',
    service: 'mannmitra-api',
    time: new Date().toISOString(),
    db: dbState === 1 ? 'connected' : 'disconnected',
    uptimeSec: Math.round(process.uptime()),
  });
});

export default router;
