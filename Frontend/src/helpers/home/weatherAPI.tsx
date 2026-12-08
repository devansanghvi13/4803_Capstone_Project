import { authFetch } from '../login/sessionGuard';

const api = import.meta.env.DEV ? '/api/auth' : (import.meta.env.VITE_API_URL ?? '/api/auth');

export type WeatherForecast = {
  timezone: string;
  hours: {
    time: string;
    temperature_f: number | null;
    precipitation_mm: number | null;
    precipitation_probability_pct: number | null;
    weather_code?: number | null;
  }[];
};

export async function getWeather(
  latitude: string,
  longitude: string,
  signal?: AbortSignal,
): Promise<WeatherForecast> {
  const query = new URLSearchParams({ lat: latitude, lon: longitude });
  const response = await authFetch(`${api}/weather?${query}`, {
    method: 'GET',
    signal,
  });

  if (!response.ok) {
    throw new Error(`Could not load weather (HTTP ${response.status}).`);
  }

  const forecast = await response.json();
  if (typeof forecast?.timezone !== 'string' || !Array.isArray(forecast.hours)) {
    throw new Error('Unexpected weather forecast response.');
  }
  return forecast;
}
