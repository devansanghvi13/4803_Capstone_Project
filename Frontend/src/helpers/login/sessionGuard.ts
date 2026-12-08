import { clearStoreProfile } from '../settings/storeProfile';

const PROTECTED_PREFIXES = ['/home', '/calendar', '/settings', '/connectPOS'];

let redirecting = false;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function redirectToExpiredLogin(): never {
  clearStoreProfile();
  if (!redirecting && typeof window !== 'undefined' && window.location.pathname !== '/login') {
    redirecting = true;
    window.location.assign('/login?reason=session_expired');
  }
  throw new Error('Your session has expired. Please log in again.');
}

// Wraps fetch for authenticated endpoints so any 401 clears local state and routes to /login.
export async function authFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(input, { credentials: 'include', ...init });
  if (response.status === 401) redirectToExpiredLogin();
  return response;
}
