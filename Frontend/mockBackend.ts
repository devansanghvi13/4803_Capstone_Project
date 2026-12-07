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
        weather_code: rainy && localHour >= 11 ? 61 : day % 3 === 2 ? 2 : 0,
      };
    }),
  };
}

// Shaped like POST /forecast/week: 14 days per product category, starting today.
function mockForecast() {
  const categories = { Bakery: 68, Coffee: 215, 'Drinking Chocolate': 45, Tea: 160 };
  const confidences = ['High', 'Medium', 'Low'] as const;
  const forecasts = Object.fromEntries(
    Object.entries(categories).map(([category, usual], c) => [
      category,
      Array.from({ length: 14 }, (_, d) => {
        const date = new Date();
        date.setDate(date.getDate() + d);
        const qty = Math.round(usual * (1 + 0.08 * Math.sin(d + c)) * 10) / 10;
        const confidence = confidences[(d + c) % 3];
        const spread = { High: 0.15, Medium: 0.3, Low: 0.45 }[confidence];
        return {
          date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
          qty,
          low: Math.round(qty * (1 - spread) * 10) / 10,
          high: Math.round(qty * (1 + spread) * 10) / 10,
          confidence,
        };
      }),
    ]),
  );
  return { store_id: 5, forecasts };
}

// Sample listings for the calendar, dated from the start of the requested window. They cover what the scraper can
// produce: a recurring show, an event with an end, one past midnight, one with no time, and a bare listing.
function mockEvents(startDate: string) {
  const day = (offset: number) => {
    const date = new Date(`${startDate}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  };
  const at = (offset: number, hour: number, minute = 0, nextDay = 0) => // hour in New York (UTC-5)
    new Date(`${day(offset + nextDay)}T00:00:00Z`).getTime() + ((hour + 5) * 60 + minute) * 60_000;
  const iso = (ms: number) => new Date(ms).toISOString();
  const seen = new Date().toISOString();
  const base = { timezone: 'America/New_York', city: 'Atlanta', last_seen_at: seen };
  return [
    { ...base, id: 'fox-1', name: 'Holiday Pops Concert', local_date: day(0), venue: 'Fox Theatre', address: '660 Peachtree St NE, Atlanta, GA 30308', starts_at: iso(at(0, 14)), ends_at: iso(at(0, 16, 15)), distance_apart: 1.4, price: '$35-90', organizer: 'Atlanta Symphony Orchestra', url: 'https://www.foxtheatre.org/events/holiday-pops', description: 'The orchestra plays seasonal favorites with a full choir. Doors open one hour early and the lobby bar is open all evening.' },
    { ...base, id: 'fox-2', name: 'Holiday Pops Concert', local_date: day(0), venue: 'Fox Theatre', address: '660 Peachtree St NE, Atlanta, GA 30308', starts_at: iso(at(0, 19, 30)), ends_at: iso(at(0, 21, 45)), distance_apart: 1.4 },
    { ...base, id: 'market-1', name: 'Westside Night Market', local_date: day(0), venue: 'Westside Provisions District', starts_at: iso(at(0, 17)), ends_at: iso(at(0, 23)), distance_apart: 0.4, price: 'Free', organizer: 'Westside Merchants', description: 'Local vendors, food trucks and live music.' },
    { ...base, id: 'club-1', name: 'Late Night Showcase', local_date: day(0), venue: 'Terminal West', starts_at: iso(at(0, 21)), ends_at: iso(at(0, 1, 0, 1)), distance_apart: 0.9, price: '$20' },
    { ...base, id: 'museum-1', name: 'Winter Lights Walk', local_date: day(0), venue: 'Atlanta Botanical Garden', address: '1345 Piedmont Ave NE, Atlanta, GA 30309', distance_apart: 3.2, price: '$24', url: 'https://atlantabg.org/winter-lights', description: 'A walk through the garden lit for the season.' },
    { ...base, id: 'arena-1', name: 'Hawks vs. Celtics', local_date: day(0), venue: 'State Farm Arena', starts_at: iso(at(0, 19, 30)), distance_apart: 1.9, url: 'javascript:alert(1)' },
    { ...base, id: 'park-1', name: 'Community Yoga', local_date: day(0), venue: 'Piedmont Park', distance_apart: 4.6 },
    { ...base, id: 'bare-1', name: 'Pop-up Vintage Sale', local_date: day(0), venue: null },
    { ...base, id: 'fest-1', name: 'Peachtree Food Festival', local_date: day(1), venue: 'Centennial Olympic Park', starts_at: iso(at(1, 11)), ends_at: iso(at(1, 18, 0, 2)), distance_apart: 2.2, price: 'Free', organizer: 'Atlanta Food Society' },
    { ...base, id: 'brew-1', name: 'Trivia Night', local_date: day(2), venue: 'Monday Night Brewing', starts_at: iso(at(2, 19)), distance_apart: 0.7 },
    { ...base, id: 'brew-2', name: 'Trivia Night', local_date: day(2), venue: 'Monday Night Brewing', starts_at: iso(at(2, 19)), distance_apart: 0.7, description: 'Teams of up to six. Prizes for the top three.' },
  ];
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
          case 'GET /events':
            return send(res, 200, mockEvents(new URL(req.url ?? '', 'http://mock').searchParams.get('start_date') ?? new Date().toISOString().slice(0, 10)));
          case 'GET /weather':
            return send(res, 200, weather());
          case 'POST /forecast/week':
            return send(res, 200, mockForecast());
          default:
            return send(res, 404, { detail: `Mock backend has no route for ${route}` });
        }
      });
      server.config.logger.info('  ➜  Mock backend: /api/auth/* is faked (any login works)\n');
    },
  };
}
