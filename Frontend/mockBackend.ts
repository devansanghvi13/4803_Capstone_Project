import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

// Dev-only stand-in for Backend/server.py, used by `npm run dev:mock`.
// - Any email/password logs in. Sign up asks for a code; any 6 digits verify.
// - "Continue with Google" logs straight in.
// - Clover/Toast on Connect POS attaches the sample store, as the backend's dummy route does.
// State lives in plain cookies, so it survives reloads and dev-server restarts.
const SESSION = 'mock_session'; // 'verified' | 'pending'
const POS = 'mock_pos'; // '1' once a sample store is attached

const hours = { open: '08:00:00', close: '18:00:00' };
const store = {
  store_name: 'Sublime Doughnuts',
  store_address: '535 10th St NW, Atlanta, GA 30318',
  store_lat: '33.7816',
  store_lon: '-84.4069',
  ...Object.fromEntries(
    ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].flatMap(day => [
      [`${day}_open`, hours.open],
      [`${day}_close`, hours.close],
    ]),
  ),
};

function weather() {
  const start = new Date();
  start.setUTCMinutes(0, 0, 0);
  return {
    timezone: 'America/New_York',
    hours: Array.from({ length: 7 * 24 }, (_, i) => {
      const time = new Date(start.getTime() + i * 3_600_000);
      const day = Math.floor(i / 24);
      const localHour = (time.getUTCHours() + 19) % 24; // UTC-5
      const rainy = day % 3 === 1;
      return {
        time: time.toISOString(),
        temperature_f: Math.round(55 + 12 * Math.sin(((localHour - 9) / 24) * 2 * Math.PI) + day),
        precipitation_mm: rainy && localHour >= 11 ? 1.2 : 0,
        precipitation_probability_pct: rainy ? 70 : 10,
      };
    }),
  };
}

function send(res: ServerResponse, status: number, body?: unknown) {
  res.statusCode = status;
  if (body === undefined) return res.end();
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

function cookie(name: string, value: string | null) {
  return value === null ? `${name}=; Path=/; Max-Age=0; SameSite=Lax` : `${name}=${value}; Path=/; Max-Age=1800; SameSite=Lax`;
}

function readCookie(req: IncomingMessage, name: string) {
  return req.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`))?.[1] ?? null;
}

async function readJson(req: IncomingMessage): Promise<Record<string, string>> {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function mockBackend(): Plugin {
  return {
    name: 'mock-backend',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/auth', async (req, res) => {
        const route = `${req.method} ${req.url?.split('?')[0]}`;
        const body = req.method === 'POST' ? await readJson(req) : {};
        const session = readCookie(req, SESSION);
        const hasPos = readCookie(req, POS) === '1';
        const login = () => res.setHeader('Set-Cookie', cookie(SESSION, 'verified'));
        await new Promise(r => setTimeout(r, 300)); // feel like a network call

        switch (route) {
          case 'GET /session':
            return session
              ? send(res, 200, { email_verified: session === 'verified', connected_pos: hasPos })
              : send(res, 401, { detail: 'Please log in.' });
          case 'POST /login':
            if (!body.email || !body.password) return send(res, 401, { detail: 'Incorrect email or password.' });
            login();
            return send(res, 200, { email_verified: true });
          case 'POST /signup':
            return send(res, 200, { email_verified: false });
          case 'POST /email/verify':
            if (!/^\d{6}$/.test(body.code ?? '')) return send(res, 401, { detail: 'Incorrect code, try again.' });
            login();
            return send(res, 200, { email_verified: true });
          case 'POST /email/resend':
            return send(res, 200, null);
          case 'GET /auth/google/start':
            login();
            res.setHeader('Location', hasPos ? '/home' : '/connectPOS');
            return send(res, 302);
          case 'POST /logout':
            res.setHeader('Set-Cookie', [cookie(SESSION, null), cookie(POS, null)]);
            return send(res, 204);
          case 'GET /dummy/create/store':
          case 'POST /clover/start':
            if (!session) return send(res, 401, { detail: 'Your session expired. Please log in again.' });
            res.setHeader('Set-Cookie', cookie(POS, '1'));
            return send(res, 200, route.startsWith('POST') ? { authorization_url: '/home' } : null);
          case 'GET /store/details':
            return hasPos ? send(res, 200, store) : send(res, 502, { detail: 'Error: Store does not exist.' });
          case 'GET /weather':
            return send(res, 200, weather());
          default:
            return send(res, 404, { detail: `Mock backend has no route for ${route}` });
        }
      });
      server.config.logger.info('  ➜  Mock backend: /api/auth/* is faked (any login works)\n');
    },
  };
}
