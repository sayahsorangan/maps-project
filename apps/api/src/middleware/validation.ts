import type { Request, Response, NextFunction } from 'express';
import type { ZodSchema } from 'zod';

/**
 * Express middleware factory: validates req.body against a Zod schema.
 * Returns 400 with safe error details on failure (A05: Injection / A10: Exceptional Conditions).
 */
export function validateBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));

      res.status(400).json({ error: 'Validation failed', details: errors });
      return;
    }

    // Replace body with parsed (safe) data
    req.body = result.data;
    next();
  };
}
