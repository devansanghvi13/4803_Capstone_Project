import { authFetch } from '../login/sessionGuard';

const api = import.meta.env.VITE_API_URL;

export type ChatMessage = { role: 'user' | 'assistant'; content: string };

// POST /chat: send the whole conversation so far (the last message is the new question) and get the assistant's reply.
export async function askAssistant(messages: ChatMessage[], signal?: AbortSignal): Promise<string> {
  const response = await authFetch(`${api}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Stocksavvy-Request': '1' }, // checked in @app.middleware("http") server
    body: JSON.stringify({ messages }),
    signal,
  });

  if (!response.ok) {
    throw new Error(`Could not reach the assistant (HTTP ${response.status}).`);
  }

  const { reply } = await response.json();
  if (typeof reply !== 'string') {
    throw new Error('Unexpected assistant response.');
  }
  return reply;
}
