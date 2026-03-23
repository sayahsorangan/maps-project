import type {
  ChatRequest,
  ChatResponse,
  PlaceSearchRequest,
  PlaceSearchResponse,
  DirectionsRequest,
  DirectionsResponse,
} from '@maps-project/shared-types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3333';

class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = new URL(path, API_BASE);

  const res = await fetch(url.toString(), {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(
      (body as { error?: string }).error || `Request failed (${res.status})`,
      res.status,
      body
    );
  }

  return res.json() as Promise<T>;
}

export async function sendChatMessage(
  body: ChatRequest
): Promise<ChatResponse> {
  return request<ChatResponse>('/api/chat', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function searchPlaces(
  body: PlaceSearchRequest
): Promise<PlaceSearchResponse> {
  return request<PlaceSearchResponse>('/api/places/search', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function getDirections(
  body: DirectionsRequest
): Promise<DirectionsResponse> {
  return request<DirectionsResponse>('/api/directions', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}
