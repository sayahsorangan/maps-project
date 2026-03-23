import { z } from 'zod';

// ── Chat Message ───────────────────────────────────────────────
export const ChatRoleSchema = z.enum(['user', 'assistant', 'system']);
export type ChatRole = z.infer<typeof ChatRoleSchema>;

export const PlaceResultSchema = z.object({
  placeId: z.string(),
  name: z.string(),
  address: z.string(),
  lat: z.number(),
  lng: z.number(),
  rating: z.number().optional(),
  userRatingsTotal: z.number().optional(),
  types: z.array(z.string()).optional(),
  priceLevel: z.number().optional(),
  openNow: z.boolean().optional(),
  photoUrl: z.string().optional(),
});
export type PlaceResult = z.infer<typeof PlaceResultSchema>;

export const MapDataSchema = z.object({
  places: z.array(PlaceResultSchema),
  center: z.object({ lat: z.number(), lng: z.number() }),
  zoom: z.number().default(13),
});
export type MapData = z.infer<typeof MapDataSchema>;

export const ChatMessageSchema = z.object({
  id: z.string(),
  role: ChatRoleSchema,
  content: z.string(),
  timestamp: z.number(),
  mapData: MapDataSchema.optional(),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

// ── API Request / Response ─────────────────────────────────────
export const ChatRequestSchema = z.object({
  message: z
    .string()
    .min(1, 'Message cannot be empty')
    .max(2000, 'Message too long'),
  conversationHistory: z.array(ChatMessageSchema).max(50).optional(),
});
export type ChatRequest = z.infer<typeof ChatRequestSchema>;

export const ChatResponseSchema = z.object({
  message: ChatMessageSchema,
});
export type ChatResponse = z.infer<typeof ChatResponseSchema>;

// ── Places Search ──────────────────────────────────────────────
export const PlaceSearchRequestSchema = z.object({
  query: z.string().min(1).max(500),
  location: z
    .object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
    })
    .optional(),
  radius: z.number().min(100).max(50000).default(5000),
  type: z.string().optional(),
});
export type PlaceSearchRequest = z.infer<typeof PlaceSearchRequestSchema>;

export const PlaceSearchResponseSchema = z.object({
  places: z.array(PlaceResultSchema),
  center: z.object({ lat: z.number(), lng: z.number() }),
});
export type PlaceSearchResponse = z.infer<typeof PlaceSearchResponseSchema>;

// ── Directions ─────────────────────────────────────────────────
export const DirectionsRequestSchema = z.object({
  origin: z.string().min(1).max(500),
  destination: z.string().min(1).max(500),
  mode: z
    .enum(['driving', 'walking', 'bicycling', 'transit'])
    .default('driving'),
});
export type DirectionsRequest = z.infer<typeof DirectionsRequestSchema>;

export const DirectionsStepSchema = z.object({
  instruction: z.string(),
  distance: z.string(),
  duration: z.string(),
});

export const DirectionsResponseSchema = z.object({
  origin: z.string(),
  destination: z.string(),
  distance: z.string(),
  duration: z.string(),
  steps: z.array(DirectionsStepSchema),
  polyline: z.string().optional(),
  googleMapsUrl: z.string(),
});
export type DirectionsResponse = z.infer<typeof DirectionsResponseSchema>;

// ── LLM Parsed Intent ──────────────────────────────────────────
export const LlmLocationIntentSchema = z.object({
  hasLocationIntent: z.boolean(),
  searchQuery: z.string().optional(),
  placeType: z.string().optional(),
  area: z.string().optional(),
  conversationalResponse: z.string(),
});
export type LlmLocationIntent = z.infer<typeof LlmLocationIntentSchema>;
