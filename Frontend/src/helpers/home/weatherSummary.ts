import type { DayHours } from '../settings/storeProfile';
import type { WeatherForecast } from './weatherAPI';

const weatherIconMap: Record<number, { file: string; alt: string }> = {
  0: { file: '0', alt: 'Clear sky' },
  1: { file: '1', alt: 'Mainly clear' },
  2: { file: '2', alt: 'Partly cloudy' },
  3: { file: '3', alt: 'Overcast' },
  45: { file: '45', alt: 'Fog' },
  48: { file: '48', alt: 'Freezing fog' },
  51: { file: '51', alt: 'Light drizzle' },
  53: { file: '53', alt: 'Drizzle' },
  55: { file: '55', alt: 'Dense drizzle' },
  56: { file: '66', alt: 'Light freezing drizzle' },
  57: { file: '67', alt: 'Freezing drizzle' },
  61: { file: '61', alt: 'Light rain' },
  62: { file: '62', alt: 'Moderate rain' },
  63: { file: '62', alt: 'Moderate rain' },
  65: { file: '65', alt: 'Heavy rain' },
  66: { file: '66', alt: 'Light freezing rain' },
  67: { file: '67', alt: 'Freezing rain' },
  71: { file: '71', alt: 'Light snow' },
  73: { file: '73', alt: 'Snow' },
  75: { file: '75', alt: 'Heavy snow' },
  77: { file: '77', alt: 'Snow grains' },
  80: { file: '80', alt: 'Light rain showers' },
  81: { file: '81', alt: 'Rain showers' },
  82: { file: '82', alt: 'Heavy rain showers' },
  85: { file: '85', alt: 'Light snow showers' },
  86: { file: '86', alt: 'Snow showers' },
  95: { file: '95', alt: 'Thunderstorm' },
  96: { file: '96', alt: 'Thunderstorm with hail' },
  99: { file: '99', alt: 'Severe thunderstorm' },
};

function collectDayWeather(
  forecast: WeatherForecast | undefined,
  day: string,
  hours?: DayHours,
) {
  if (!forecast || hours?.open === false) return null;

  const localTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: forecast.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const temperatures: number[] = [];
  const precipitationChances: number[] = [];
  const precipitationAmounts: number[] = [];
  const weatherCodes: number[] = [];

  function localDateAndTime(timestamp: number) {
    const parts = Object.fromEntries(
      localTime.formatToParts(timestamp).map(({ type, value }) => [type, value]),
    );
    return {
      date: `${parts.year}-${parts.month}-${parts.day}`,
      time: `${parts.hour}:${parts.minute}`,
    };
  }

  for (const hour of forecast.hours) {
    const timestamp = Date.parse(hour.time);
    const { date, time } = localDateAndTime(timestamp);
    const inHours = date === day && (!hours || (time >= hours.from && time < hours.to));
    if (inHours && hour.temperature_f !== null) {
      temperatures.push(hour.temperature_f);
    }
    if (inHours && typeof hour.weather_code === 'number' && Number.isFinite(hour.weather_code)) {
      weatherCodes.push(Math.round(hour.weather_code));
    }
    // The precipitation probability applies to the hour ending at this timestamp.
    const precipitationInRange = hours
      ? date === day && time > hours.from && time <= hours.to
      : (time === '00:00' ? localDateAndTime(timestamp - 1).date : date) === day;
    if (precipitationInRange && hour.precipitation_probability_pct !== null) {
      precipitationChances.push(hour.precipitation_probability_pct);
    }
    if (precipitationInRange && hour.precipitation_mm !== null) {
      precipitationAmounts.push(hour.precipitation_mm);
    }
  }

  return { temperatures, precipitationChances, precipitationAmounts, weatherCodes };
}

export function summarizeWeather(
  forecast: WeatherForecast | undefined,
  day: string,
  hours?: DayHours,
) {
  const data = collectDayWeather(forecast, day, hours);
  if (!data) return '';

  const summary: string[] = [];
  if (data.temperatures.length) {
    const average = data.temperatures.reduce((sum, temperature) => sum + temperature, 0) / data.temperatures.length;
    summary.push(`${Math.round(average)}°F avg`);
  }
  if (data.precipitationChances.length) {
    summary.push(`Up to ${Math.round(Math.max(...data.precipitationChances))}% chance of precipitation`);
  }
  return summary.join(' · ');
}

export function weatherIcon(
  forecast: WeatherForecast | undefined,
  day: string,
  hours?: DayHours,
): { src: string; alt: string } | undefined {
  const data = collectDayWeather(forecast, day, hours);
  if (!data) return undefined;

  const knownCodes = data.weatherCodes.filter((code) => code in weatherIconMap);
  if (knownCodes.length) {
    const code = Math.max(...knownCodes);
    const match = weatherIconMap[code];
    return { src: `/images/weather/${match.file}.png`, alt: match.alt };
  }

  // Fallback when an older forecast payload has no weather_code.
  const rainy =
    data.precipitationAmounts.some((mm) => mm > 0) ||
    data.precipitationChances.some((pct) => pct >= 50);
  if (data.temperatures.length || data.precipitationChances.length) {
    const fallback = weatherIconMap[rainy ? 61 : 0];
    return { src: `/images/weather/${fallback.file}.png`, alt: fallback.alt };
  }
  return undefined;
}

export function dayWeatherBadge(
  forecast: WeatherForecast | undefined,
  day: string,
): { temp: string; icon?: { src: string; alt: string }; summary: string } | undefined {
  const data = collectDayWeather(forecast, day);
  if (!data || !data.temperatures.length) return undefined;
  const avg = Math.round(
    data.temperatures.reduce((sum, temperature) => sum + temperature, 0) / data.temperatures.length,
  );
  return {
    temp: `${avg}°`,
    icon: weatherIcon(forecast, day),
    summary: summarizeWeather(forecast, day),
  };
}
