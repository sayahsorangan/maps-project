import { config } from 'dotenv';
import { resolve } from 'node:path';

// Load .env before anything else — OWASP A04 (Cryptographic Failures: env-only secrets)
config({ path: resolve(__dirname, '../.env') });

import { createApp } from './app.js';
import { getEnv } from './config/env.js';
import { logger } from './middleware/logger.js';

const env = getEnv();
const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info(`API server listening at http://localhost:${env.PORT}`);
});

// Graceful shutdown
function shutdown(signal: string) {
  logger.info(`${signal} received — shutting down gracefully`);
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
  // Force close after 10s
  setTimeout(() => process.exit(1), 10_000);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

server.on('error', (err) => {
  logger.error({ err }, 'Server error');
  process.exit(1);
});
