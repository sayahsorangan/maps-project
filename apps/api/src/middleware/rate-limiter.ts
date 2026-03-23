import rateLimit from 'express-rate-limit';
import { getEnv } from '../config/env.js';

/**
 * General API rate limiter — OWASP A01 (Broken Access Control).
 */
export function createRateLimiter() {
  const env = getEnv();
  return rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please try again later.' },
  });
}

/**
 * Stricter rate limiter for the chat endpoint (LLM calls are expensive).
 */
export function createChatRateLimiter() {
  const env = getEnv();
  return rateLimit({
    windowMs: 60 * 1000, // 1 minute window
    max: env.CHAT_RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Chat rate limit exceeded. Please slow down.' },
  });
}
