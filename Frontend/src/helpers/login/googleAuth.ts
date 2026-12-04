const api = import.meta.env.VITE_API_URL ?? '/api/auth';

export function startGoogleSignIn() {
  window.location.assign(`${api}/auth/google/start`);
}
