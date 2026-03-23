import { getEnv } from '../config/env.js';
import { logger } from '../middleware/logger.js';
import type { LlmLocationIntent } from '@maps-project/shared-types';

/** Whitelisted Ollama URL — OWASP A06/SSRF prevention */
function getOllamaUrl(path: string): string {
  const env = getEnv();
  const base = env.OLLAMA_BASE_URL;
  // Only allow the configured Ollama base URL — never user-controlled URLs
  const url = new URL(path, base);
  if (url.origin !== new URL(base).origin) {
    throw new Error('Invalid Ollama URL — potential SSRF attempt');
  }
  return url.toString();
}

const SYSTEM_PROMPT = `You are a helpful location and travel assistant. When users ask about places to go, eat, visit, or explore, you should:

1. Provide a helpful, conversational response about what you'd recommend.
2. Extract the search intent and include a JSON block at the END of your response in this exact format:

\`\`\`json
{
  "hasLocationIntent": true,
  "searchQuery": "Italian restaurants",
  "placeType": "restaurant",
  "area": "Shibuya, Tokyo"
}
\`\`\`

If the user's message is NOT about finding places (e.g., general conversation, greetings), respond normally and include:

\`\`\`json
{
  "hasLocationIntent": false,
  "searchQuery": "",
  "placeType": "",
  "area": ""
}
\`\`\`

IMPORTANT RULES:
- Always include the JSON block at the end of every response.
- The "searchQuery" should be what to search for in Google Maps (e.g., "best ramen", "coffee shops").
- The "area" should be the location/area the user mentioned or implied.
- The "placeType" should be one of: restaurant, cafe, bar, hotel, tourist_attraction, park, museum, shopping_mall, gym, hospital, pharmacy, gas_station, or leave empty if unclear.
- Be concise but helpful in your conversational response.`;

/**
 * Strip HTML tags from user input to prevent prompt injection via HTML — OWASP A05 (Injection).
 */
function sanitizeInput(input: string): string {
  return input.replace(/<[^>]*>/g, '').trim();
}

/**
 * Parse the LLM response to extract the JSON intent block.
 */
export function parseLlmResponse(content: string): LlmLocationIntent {
  const defaultIntent: LlmLocationIntent = {
    hasLocationIntent: false,
    conversationalResponse: content,
  };

  try {
    // Extract JSON block from markdown code fence
    const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/);
    if (!jsonMatch) {
      return defaultIntent;
    }

    const parsed = JSON.parse(jsonMatch[1]);
    const conversational = content.replace(/```json[\s\S]*?```/, '').trim();

    return {
      hasLocationIntent: Boolean(parsed.hasLocationIntent),
      searchQuery: typeof parsed.searchQuery === 'string' ? parsed.searchQuery : undefined,
      placeType: typeof parsed.placeType === 'string' ? parsed.placeType : undefined,
      area: typeof parsed.area === 'string' ? parsed.area : undefined,
      conversationalResponse: conversational || content,
    };
  } catch {
    logger.warn('Failed to parse LLM JSON intent block');
    return defaultIntent;
  }
}

export interface OllamaChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/**
 * Send a chat completion request to the local Ollama instance.
 * Uses AbortController for 60s timeout — OWASP A10 (Exceptional Conditions).
 */
export async function chatWithOllama(
  userMessage: string,
  conversationHistory: OllamaChatMessage[] = []
): Promise<string> {
  const env = getEnv();
  const sanitized = sanitizeInput(userMessage);

  if (!sanitized) {
    throw Object.assign(new Error('Message cannot be empty after sanitization'), {
      statusCode: 400,
    });
  }

  const messages: OllamaChatMessage[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...conversationHistory.slice(-10), // Keep last 10 messages for context
    { role: 'user', content: sanitized },
  ];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60_000);

  try {
    const response = await fetch(getOllamaUrl('/api/chat'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.OLLAMA_MODEL,
        messages,
        stream: false,
        options: {
          temperature: 0.7,
          num_predict: 1024,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      logger.error({ status: response.status, errorText }, 'Ollama API error');
      throw Object.assign(
        new Error('LLM service is temporarily unavailable'),
        { statusCode: 503 }
      );
    }

    const data = (await response.json()) as { message?: { content?: string } };

    if (!data.message?.content) {
      throw Object.assign(new Error('Empty response from LLM'), {
        statusCode: 503,
      });
    }

    return data.message.content;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      logger.error('Ollama request timed out after 60s');
      throw Object.assign(
        new Error('LLM request timed out. Please try again.'),
        { statusCode: 504 }
      );
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
