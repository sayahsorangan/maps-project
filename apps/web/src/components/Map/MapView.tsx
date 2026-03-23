'use client';

import { APIProvider, Map, AdvancedMarker, Pin, InfoWindow } from '@vis.gl/react-google-maps';
import { useState } from 'react';
import type { MapData, PlaceResult } from '@maps-project/shared-types';

interface MapViewProps {
  mapData: MapData;
}

const GOOGLE_MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY || '';

export function MapView({ mapData }: MapViewProps) {
  const [selectedPlace, setSelectedPlace] = useState<PlaceResult | null>(null);

  if (!GOOGLE_MAPS_KEY || GOOGLE_MAPS_KEY === 'YOUR_GOOGLE_MAPS_BROWSER_KEY_HERE') {
    return (
      <div className="flex h-48 items-center justify-center rounded-lg bg-gray-100 text-sm text-gray-500">
        <div className="text-center">
          <p className="font-medium">Map preview unavailable</p>
          <p className="mt-1 text-xs">
            Set NEXT_PUBLIC_GOOGLE_MAPS_KEY in .env.local to enable maps
          </p>
          {/* Fallback: show places as a list with Google Maps links */}
          <div className="mt-2 space-y-1">
            {mapData.places.slice(0, 3).map((p) => (
              <a
                key={p.placeId}
                href={`https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(p.placeId)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-blue-600 underline hover:text-blue-800"
              >
                📍 {p.name}
              </a>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <APIProvider apiKey={GOOGLE_MAPS_KEY}>
      <div className="h-64 w-full overflow-hidden rounded-lg border border-gray-200">
        <Map
          defaultCenter={mapData.center}
          defaultZoom={mapData.zoom}
          gestureHandling="cooperative"
          disableDefaultUI={false}
          mapId="maps-discovery"
        >
          {mapData.places.map((place) => (
            <AdvancedMarker
              key={place.placeId}
              position={{ lat: place.lat, lng: place.lng }}
              title={place.name}
              onClick={() => setSelectedPlace(place)}
            >
              <Pin background="#3B82F6" glyphColor="#fff" borderColor="#1D4ED8" />
            </AdvancedMarker>
          ))}

          {selectedPlace && (
            <InfoWindow
              position={{ lat: selectedPlace.lat, lng: selectedPlace.lng }}
              onCloseClick={() => setSelectedPlace(null)}
            >
              <div className="max-w-[200px] p-1">
                <h4 className="text-sm font-semibold">{selectedPlace.name}</h4>
                <p className="mt-0.5 text-xs text-gray-600">
                  {selectedPlace.address}
                </p>
                {selectedPlace.rating && (
                  <p className="mt-0.5 text-xs">⭐ {selectedPlace.rating}</p>
                )}
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                    selectedPlace.address
                  )}&destination_place_id=${encodeURIComponent(
                    selectedPlace.placeId
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block text-xs text-blue-600 underline"
                >
                  Get Directions →
                </a>
              </div>
            </InfoWindow>
          )}
        </Map>
      </div>
    </APIProvider>
  );
}
