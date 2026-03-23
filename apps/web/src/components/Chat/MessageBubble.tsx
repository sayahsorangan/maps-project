'use client';

import type { ChatMessage } from '@maps-project/shared-types';
import { PlaceCard } from '../Map/PlaceCard';
import { MapView } from '../Map/MapView';

interface MessageBubbleProps {
  message: ChatMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] space-y-3 ${
          isUser
            ? 'rounded-2xl rounded-br-md bg-blue-600 px-4 py-3 text-white'
            : 'rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-sm ring-1 ring-gray-100'
        }`}
      >
        {/* Message text */}
        <p className="whitespace-pre-wrap text-sm leading-relaxed">
          {message.content}
        </p>

        {/* Map & Places — only for assistant messages with mapData */}
        {!isUser && message.mapData && message.mapData.places.length > 0 && (
          <div className="mt-3 space-y-3">
            {/* Embedded Google Map */}
            <MapView mapData={message.mapData} />

            {/* Place cards */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                Found {message.mapData.places.length} places
              </p>
              {message.mapData.places.map((place) => (
                <PlaceCard key={place.placeId} place={place} />
              ))}
            </div>
          </div>
        )}

        {/* Timestamp */}
        <p
          className={`text-[10px] ${
            isUser ? 'text-blue-200' : 'text-gray-400'
          }`}
        >
          {new Date(message.timestamp).toLocaleTimeString()}
        </p>
      </div>
    </div>
  );
}
