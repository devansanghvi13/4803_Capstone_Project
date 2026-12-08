import { authFetch } from '../login/sessionGuard';

const api = import.meta.env.DEV ? '/api/auth' : (import.meta.env.VITE_API_URL ?? '/api/auth');

// One day of the model's prediction for a product category. low/high: the 10th to 90th percentile range.
export type DayForecast = {
  date: string; // YYYY-MM-DD in the store's time zone
  qty: number;
  low: number;
  high: number;
  confidence: 'Low' | 'Medium' | 'High';
};

export type WeekForecast = {
  store_id: number;
  forecasts: Record<string, DayForecast[]>; // keyed by product category
};

// POST /forecast/week: the backend pulls the daily weather for this location and runs the model for each day.
export async function getWeekForecast(
  latitude: string,
  longitude: string,
  signal?: AbortSignal,
): Promise<WeekForecast> {
  const response = await authFetch(`${api}/forecast/week`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Stocksavvy-Request': '1' }, // checked in @app.middleware("http") server
    body: JSON.stringify({ lat: Number(latitude), lon: Number(longitude) }),
    signal,
  });

  if (!response.ok) {
    throw new Error(`Could not load the forecast (HTTP ${response.status}).`);
  }

  const forecast = await response.json();
  if (
    !forecast?.forecasts ||
    typeof forecast.forecasts !== 'object' ||
    !Object.values(forecast.forecasts).every(Array.isArray)
  ) {
    throw new Error('Unexpected forecast response.');
  }
  return forecast;
}
