import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { getEnv } from './config/env.js';
import { httpLogger } from './middleware/logger.js';
import { createRateLimiter } from './middleware/rate-limiter.js';
import { errorHandler } from './middleware/error-handler.js';
import chatRoutes from './routes/chat.routes.js';
import placesRoutes from './routes/places.routes.js';
import directionsRoutes from './routes/directions.routes.js';

export function createApp() {
  const env = getEnv();
  const app = express();

  // ── Security Headers — OWASP A02 (Security Misconfiguration) ──
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https://maps.googleapis.com', 'https://maps.gstatic.com'],
          connectSrc: ["'self'"],
          frameSrc: ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false, // Required for Google Maps images
    })
  );

  // ── CORS — OWASP A02 (Security Misconfiguration) ──
  app.use(
    cors({
      origin: env.FRONTEND_URL,
      methods: ['GET', 'POST'],
      allowedHeaders: ['Content-Type', 'X-Request-Id'],
      maxAge: 600, // Preflight cache: 10 minutes
    })
  );

  // ── Request Logging — OWASP A09 (Security Logging) ──
  app.use(httpLogger);

  // ── Body Parsing ──
  app.use(express.json({ limit: '100kb' })); // Limit body size

  // ── Rate Limiting — OWASP A01 (Broken Access Control) ──
  app.use(createRateLimiter());

  // ── Health Check ──
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // ── Routes ──
  app.use('/api/chat', chatRoutes);
  app.use('/api/places', placesRoutes);
  app.use('/api/directions', directionsRoutes);

  // ── 404 Handler ──
  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // ── Global Error Handler — OWASP A10 (Exceptional Conditions) ──
  app.use(errorHandler);

  return app;
}
