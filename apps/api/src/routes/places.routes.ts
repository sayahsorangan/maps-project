import { Router } from 'express';
import { PlaceSearchRequestSchema } from '@maps-project/shared-types';
import { validateBody } from '../middleware/validation.js';
import { searchPlaces } from '../services/maps.service.js';

const router = Router();

/**
 * POST /api/places/search
 * Proxied Google Places text search — OWASP A06 (Insecure Design: backend proxy pattern).
 */
router.post('/search', validateBody(PlaceSearchRequestSchema), async (req, res, next) => {
  try {
    const { query, location, radius, type } = req.body;
    const result = await searchPlaces(query, location, radius, type);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
