'use client';

import type { PlaceResult } from '@maps-project/shared-types';

interface PlaceCardProps {
  place: PlaceResult;
}

export function PlaceCard({ place }: PlaceCardProps) {
  // Build a safe Google Maps directions URL
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    place.address
  )}&destination_place_id=${encodeURIComponent(place.placeId)}`;

  // Build a Google Maps place URL
  const placeUrl = `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(
    place.placeId
  )}`;

  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h4 className="truncate text-sm font-medium text-gray-900">
            {place.name}
          </h4>
          <p className="mt-0.5 text-xs text-gray-500 line-clamp-1">
            {place.address}
          </p>

          <div className="mt-1.5 flex items-center gap-3">
            {place.rating !== undefined && (
              <span className="flex items-center gap-0.5 text-xs">
                <svg
                  className="h-3.5 w-3.5 text-yellow-400"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                <span className="font-medium">{place.rating}</span>
                {place.userRatingsTotal !== undefined && (
                  <span className="text-gray-400">
                    ({place.userRatingsTotal})
                  </span>
                )}
              </span>
            )}
            {place.openNow !== undefined && (
              <span
                className={`text-xs font-medium ${
                  place.openNow ? 'text-green-600' : 'text-red-500'
                }`}
              >
                {place.openNow ? 'Open' : 'Closed'}
              </span>
            )}
            {place.priceLevel !== undefined && (
              <span className="text-xs text-gray-500">
                {'$'.repeat(place.priceLevel)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="mt-2 flex gap-2">
        <a
          href={placeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-xs font-medium text-blue-600 ring-1 ring-blue-200 transition-colors hover:bg-blue-50"
        >
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
            />
          </svg>
          View on Map
        </a>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-blue-700"
        >
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
            />
          </svg>
          Get Directions
        </a>
      </div>
    </div>
  );
}
