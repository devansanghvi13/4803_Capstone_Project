export type EmailAccount = { email_verified: boolean; connected_pos: boolean };

const api = import.meta.env.DEV ? '/api/auth' : (import.meta.env.VITE_API_URL ?? '/api/auth');

export class IncorrectEmailCode extends Error {}

export class EmailSessionExpired extends Error {}


export async function getEmailSession(signal?: AbortSignal): Promise<EmailAccount | null> {
  const response = await fetch(`${api}/session`, { credentials: 'include', signal });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Could not check your email session.');
  const account = await response.json();
  if (typeof account?.email_verified !== 'boolean') {
    throw new Error('Could not read your email verification status.');
  }
  if (typeof account?.connected_pos !== 'boolean') {
    throw new Error('Could not check POS connection status.');
  }
  return account;
}

export async function postEmailAuth(path: string, body: Record<string, string> = {}) {
  const response = await fetch(`${api}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Stocksavvy-Request': '1' }, // checked in @app.middleware("http") server
    credentials: 'include',
    body: JSON.stringify(body),
  });
  if (response.status === 204) return null;
  const result = await response.json().catch(() => null);
  if (response.status === 401 && result?.detail === 'Your session expired. Please log in again.') {
    throw new EmailSessionExpired(result.detail);
  }
  if (path === 'email/verify' && response.status === 401) {
    throw new IncorrectEmailCode('Incorrect code. Try again.');
  }
  if (!response.ok) throw new Error(typeof result?.detail === 'string' ? result.detail : 'Please try again.');
  return result;
}
