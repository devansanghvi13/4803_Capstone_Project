// Dates are handled as local "YYYY-MM-DD" keys so a day never shifts across a UTC boundary.
export function dateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function fromKey(key: string) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export type Holiday = { date: string; name: string };

// The nth weekday of a month (weekday 0 is Sunday), or the last one when n is -1.
function weekdayOf(year: number, month: number, weekday: number, n: number) {
  if (n === -1) {
    const last = new Date(year, month + 1, 0);
    return new Date(
      year,
      month,
      last.getDate() - ((last.getDay() - weekday + 7) % 7),
    );
  }
  const first = new Date(year, month, 1).getDay();
  return new Date(year, month, 1 + ((weekday - first + 7) % 7) + (n - 1) * 7);
}

// Western Easter (anonymous Gregorian algorithm).
function easter(year: number) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month, day);
}

// U.S. federal holidays plus the observances that tend to change what food shops sell.
// These are calendar facts; the page does not claim how any of them affects demand.
export function holidaysFor(year: number): Holiday[] {
  const fixed = (month: number, day: number) => new Date(year, month, day);
  const list: [Date, string][] = [
    [fixed(0, 1), 'New Year’s Day'],
    [weekdayOf(year, 0, 1, 3), 'Martin Luther King Jr. Day'],
    [fixed(1, 14), 'Valentine’s Day'],
    [weekdayOf(year, 1, 1, 3), 'Presidents’ Day'],
    [fixed(2, 17), 'St. Patrick’s Day'],
    [easter(year), 'Easter'],
    [weekdayOf(year, 4, 0, 2), 'Mother’s Day'],
    [weekdayOf(year, 4, 1, -1), 'Memorial Day'],
    [weekdayOf(year, 5, 5, 1), 'National Doughnut Day'],
    [weekdayOf(year, 5, 0, 3), 'Father’s Day'],
    [fixed(5, 19), 'Juneteenth'],
    [fixed(6, 4), 'Independence Day'],
    [weekdayOf(year, 8, 1, 1), 'Labor Day'],
    [weekdayOf(year, 9, 1, 2), 'Columbus Day / Indigenous Peoples’ Day'],
    [fixed(9, 31), 'Halloween'],
    [fixed(10, 11), 'Veterans Day'],
    [weekdayOf(year, 10, 4, 4), 'Thanksgiving'],
    [fixed(11, 24), 'Christmas Eve'],
    [fixed(11, 25), 'Christmas Day'],
    [fixed(11, 31), 'New Year’s Eve'],
  ];
  return list.map(([date, name]) => ({ date: dateKey(date), name }));
}
