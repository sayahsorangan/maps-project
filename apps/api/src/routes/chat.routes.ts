import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { ChatRequestSchema } from '@maps-project/shared-types';
import type { ChatMessage, ChatResponse, MapData } from '@maps-project/shared-types';
import { validateBody } from '../middleware/validation.js';
import { createChatRateLimiter } from '../middleware/rate-limiter.js';
import { chatWithOllama, parseLlmResponse } from '../services/ollama.service.js';
import { searchPlaces } from '../services/maps.service.js';
import { logger } from '../middleware/logger.js';

const router = Router();

router.post(
  '/',
  createChatRateLimiter(),
  validateBody(ChatRequestSchema),
  async (req, res, next) => {
    try {
      const { message, conversationHistory } = req.body;

      logger.info({ message: message.substring(0, 100) }, 'Chat request received');

      // 1. Build conversation history for Ollama
      const ollamaHistory = (conversationHistory ?? [])
        .filter((m: ChatMessage) => m.role === 'user' || m.role === 'assistant')
        .map((m: ChatMessage) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

      // 2. Send to Ollama
      const llmRawResponse = await chatWithOllama(message, ollamaHistory);

      // 3. Parse LLM response for location intent
      const intent = parseLlmResponse(llmRawResponse);

      let mapData: MapData | undefined;

      // 4. If location intent detected, search Google Maps
      if (intent.hasLocationIntent && intent.searchQuery) {
        try {
          const searchQuery = intent.area
            ? `${intent.searchQuery} in ${intent.area}`
            : intent.searchQuery;

          const searchResult = await searchPlaces(
            searchQuery,
            undefined,
            5000,
            intent.placeType || undefined
          );

          if (searchResult.places.length > 0) {
            mapData = {
              places: searchResult.places,
              center: searchResult.center,
              zoom: 13,
            };
          }
        } catch (mapError) {
          // Log but don't fail the whole chat if Maps API fails
          logger.error({ err: mapError }, 'Google Maps search failed, returning LLM response only');
        }
      }

      // 5. Build response
      const assistantMessage: ChatMessage = {
        id: randomUUID(),
        role: 'assistant',
        content: intent.conversationalResponse,
        timestamp: Date.now(),
        mapData,
      };

      const response: ChatResponse = { message: assistantMessage };
      res.json(response);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
