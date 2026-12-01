import type { DayHours } from '../settings/storeProfile';
import type { WeatherForecast } from './weatherAPI';

export function summarizeWeather(
  forecast: WeatherForecast | undefined,
  day: string,
  hours?: DayHours,
) {
  if (!forecast || hours?.open === false) return '';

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
    if (date === day && (!hours || (time >= hours.from && time < hours.to)) && hour.temperature_f !== null) {
      temperatures.push(hour.temperature_f);
    }
    // The precipitation probability applies to the hour ending at this timestamp.
    const precipitationInRange = hours
      ? date === day && time > hours.from && time <= hours.to
      : (time === '00:00' ? localDateAndTime(timestamp - 1).date : date) === day;
    if (precipitationInRange && hour.precipitation_probability_pct !== null) {
      precipitationChances.push(hour.precipitation_probability_pct);
    }
  }

  const summary: string[] = [];
  if (temperatures.length) {
    const average = temperatures.reduce((sum, temperature) => sum + temperature, 0) / temperatures.length;
    summary.push(`${Math.round(average)}°F avg`);
  }
  if (precipitationChances.length) {
    summary.push(`Up to ${Math.round(Math.max(...precipitationChances))}% chance of precipitation`);
  }
  return summary.join(' · ');
}
