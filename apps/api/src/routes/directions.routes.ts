import { Router } from 'express';
import { DirectionsRequestSchema } from '@maps-project/shared-types';
import { validateBody } from '../middleware/validation.js';
import { getDirections } from '../services/maps.service.js';

const router = Router();

/**
 * POST /api/directions
 * Proxied Google Directions API — OWASP A06 (backend proxy pattern).
 */
router.post('/', validateBody(DirectionsRequestSchema), async (req, res, next) => {
  try {
    const { origin, destination, mode } = req.body;
    const result = await getDirections(origin, destination, mode);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
