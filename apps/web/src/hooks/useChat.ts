'use client';

import { useState, useCallback } from 'react';
import { randomUUID } from '@/lib/uuid';
import { sendChatMessage } from '@/lib/api-client';
import type { ChatMessage } from '@maps-project/shared-types';

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = useCallback(
    async (content: string) => {
      if (!content.trim() || isLoading) return;

      setError(null);

      const userMessage: ChatMessage = {
        id: randomUUID(),
        role: 'user',
        content: content.trim(),
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setIsLoading(true);

      try {
        const response = await sendChatMessage({
          message: content.trim(),
          conversationHistory: messages.slice(-10),
        });

        setMessages((prev) => [...prev, response.message]);
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Something went wrong';
        setError(errorMessage);

        // Add error as system message
        setMessages((prev) => [
          ...prev,
          {
            id: randomUUID(),
            role: 'assistant',
            content: `Sorry, I encountered an error: ${errorMessage}`,
            timestamp: Date.now(),
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    },
    [messages, isLoading]
  );

  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
  }, []);

  return { messages, isLoading, error, sendMessage, clearMessages };
}
