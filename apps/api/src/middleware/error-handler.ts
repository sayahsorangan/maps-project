import type { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import { logger } from './logger.js';

/**
 * Global error handler — OWASP A10 (Mishandling of Exceptional Conditions).
 * - Logs the full error for operators.
 * - Returns a sanitized message to the client (no stack traces, no internal details).
 */
export const errorHandler: ErrorRequestHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const requestId = (req as Record<string, unknown>)['id'] as string | undefined;

  logger.error(
    {
      err: { message: err.message, stack: err.stack, name: err.name },
      method: req.method,
      url: req.originalUrl,
      requestId,
    },
    'Unhandled error'
  );

  // Never leak internal error details to the client
  const statusCode =
    'statusCode' in err ? (err as { statusCode: number }).statusCode : 500;
  const safeMessage =
    statusCode >= 500
      ? 'An internal error occurred. Please try again later.'
      : err.message;

  res.status(statusCode).json({ error: safeMessage });
};
