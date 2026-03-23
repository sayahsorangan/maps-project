import { getEnv } from '../config/env.js';
import { logger } from '../middleware/logger.js';
import type {
  PlaceResult,
  PlaceSearchResponse,
  DirectionsResponse,
} from '@maps-project/shared-types';

/**
 * Build a Google Maps API URL safely — OWASP A05 (Injection).
 * Uses URL + URLSearchParams to prevent parameter injection.
 */
function mapsApiUrl(
  path: string,
  params: Record<string, string>
): string {
  const env = getEnv();
  const url = new URL(path, 'https://maps.googleapis.com');
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  url.searchParams.set('key', env.GOOGLE_MAPS_SERVER_KEY);
  return url.toString();
}

/**
 * Search places via Google Places API (Text Search).
 * All calls go through the backend — frontend never touches this key (A06: Insecure Design).
 */
export async function searchPlaces(
  query: string,
  location?: { lat: number; lng: number },
  radius = 5000,
  type?: string
): Promise<PlaceSearchResponse> {
  const params: Record<string, string> = {
    query,
    radius: String(radius),
  };

  if (location) {
    params.location = `${location.lat},${location.lng}`;
  }

  if (type) {
    params.type = type;
  }

  const url = mapsApiUrl('/maps/api/place/textsearch/json', params);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await fetch(url, { signal: controller.signal });

    if (!response.ok) {
      logger.error(
        { status: response.status },
        'Google Places API error'
      );
      throw Object.assign(
        new Error('Places search failed'),
        { statusCode: 502 }
      );
    }

    const data = (await response.json()) as {
      status: string;
      results: Array<{
        place_id: string;
        name: string;
        formatted_address: string;
        geometry: { location: { lat: number; lng: number } };
        rating?: number;
        user_ratings_total?: number;
        types?: string[];
        price_level?: number;
        opening_hours?: { open_now?: boolean };
        photos?: Array<{ photo_reference: string }>;
      }>;
    };

    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      logger.error({ apiStatus: data.status }, 'Google Places API returned error status');
      throw Object.assign(
        new Error('Places search failed'),
        { statusCode: 502 }
      );
    }

    const places: PlaceResult[] = (data.results || []).slice(0, 10).map((r) => ({
      placeId: r.place_id,
      name: r.name,
      address: r.formatted_address,
      lat: r.geometry.location.lat,
      lng: r.geometry.location.lng,
      rating: r.rating,
      userRatingsTotal: r.user_ratings_total,
      types: r.types,
      priceLevel: r.price_level,
      openNow: r.opening_hours?.open_now,
      photoUrl: r.photos?.[0]
        ? getPhotoUrl(r.photos[0].photo_reference)
        : undefined,
    }));

    // Calculate center from results or use the provided location
    const center = places.length > 0
      ? {
          lat: places.reduce((sum, p) => sum + p.lat, 0) / places.length,
          lng: places.reduce((sum, p) => sum + p.lng, 0) / places.length,
        }
      : location ?? { lat: 0, lng: 0 };

    return { places, center };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw Object.assign(
        new Error('Places search timed out'),
        { statusCode: 504 }
      );
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Build a Google Maps photo URL.
 */
function getPhotoUrl(photoReference: string): string {
  const env = getEnv();
  const url = new URL('/maps/api/place/photo', 'https://maps.googleapis.com');
  url.searchParams.set('maxwidth', '400');
  url.searchParams.set('photo_reference', photoReference);
  url.searchParams.set('key', env.GOOGLE_MAPS_SERVER_KEY);
  return url.toString();
}

/**
 * Get directions between two points.
 */
export async function getDirections(
  origin: string,
  destination: string,
  mode: string = 'driving'
): Promise<DirectionsResponse> {
  const url = mapsApiUrl('/maps/api/directions/json', {
    origin,
    destination,
    mode,
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await fetch(url, { signal: controller.signal });

    if (!response.ok) {
      logger.error(
        { status: response.status },
        'Google Directions API error'
      );
      throw Object.assign(
        new Error('Directions request failed'),
        { statusCode: 502 }
      );
    }

    const data = (await response.json()) as {
      status: string;
      routes: Array<{
        legs: Array<{
          distance: { text: string };
          duration: { text: string };
          steps: Array<{
            html_instructions: string;
            distance: { text: string };
            duration: { text: string };
          }>;
        }>;
        overview_polyline: { points: string };
      }>;
    };

    if (data.status !== 'OK' || !data.routes.length) {
      throw Object.assign(
        new Error('No route found'),
        { statusCode: 404 }
      );
    }

    const route = data.routes[0];
    const leg = route.legs[0];

    // Build a safe Google Maps directions URL for the frontend
    const gmapsUrl = new URL('https://www.google.com/maps/dir/');
    gmapsUrl.searchParams.set('api', '1');
    gmapsUrl.searchParams.set('origin', origin);
    gmapsUrl.searchParams.set('destination', destination);
    gmapsUrl.searchParams.set('travelmode', mode);

    return {
      origin,
      destination,
      distance: leg.distance.text,
      duration: leg.duration.text,
      steps: leg.steps.map((s) => ({
        instruction: s.html_instructions.replace(/<[^>]*>/g, ''), // Strip HTML
        distance: s.distance.text,
        duration: s.duration.text,
      })),
      polyline: route.overview_polyline.points,
      googleMapsUrl: gmapsUrl.toString(),
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw Object.assign(
        new Error('Directions request timed out'),
        { statusCode: 504 }
      );
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
