import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { mockBackend } from './mockBackend.ts';

// `npm run dev` proxies /api/auth to the real backend on :8000.
// `npm run dev:mock` fakes it instead (see mockBackend.ts), so no backend is needed.
export default defineConfig(({ mode }) => {
  const mock = mode === 'mock';
  return {
    plugins: mock ? [react(), mockBackend()] : [react()],
    // Connect POS and Google sign-in read VITE_API_URL directly; point them at the fake too
    define: mock ? { 'import.meta.env.VITE_API_URL': JSON.stringify('/api/auth') } : undefined,
    server: mock
      ? undefined
      : { proxy: { '/api/auth': { target: 'http://127.0.0.1:8000', rewrite: path => path.replace(/^\/api\/auth/, '') } } },
  };
});
