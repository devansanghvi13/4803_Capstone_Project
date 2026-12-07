import { dateKey } from '../calendar/holidays';
import { breakdown, confidenceOn, recommended, whyText } from './planData';
import type { Item, Plan, Settings } from './planData';

function csvCell(value: string | number) {
  const raw = String(value);
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const lines = [headers, ...rows].map((row) => row.map(csvCell).join(','));
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportDailyPlan(
  items: Item[],
  day: Date,
  dayParam: string,
  plan: Plan,
  settings: Settings,
) {
  const headers = ['Item', 'Unit', 'Recommended', 'Baseline', 'Change vs usual', 'Your quantity', 'Confidence', 'Notes'];
  const rows = items.map((item) => {
    const rec = recommended(item, day, settings);
    const { baseline } = breakdown(item, day, settings);
    const delta = rec - baseline;
    const custom = plan.quantities[item.name] ?? String(rec);
    return [
      item.name,
      item.unit,
      rec,
      baseline,
      delta > 0 ? `+${delta}` : delta,
      custom,
      confidenceOn(item, day),
      whyText(item, settings),
    ];
  });
  downloadCsv(`stocksavvy-daily-plan-${dayParam}.csv`, headers, rows);
}

export function exportWeeklyPlan(
  items: Item[],
  days: Date[],
  plannedQuantity: (item: Item, day: Date) => number,
) {
  const dayLabels = days.map((day) => dateKey(day));
  const headers = ['Item', 'Unit', ...dayLabels, 'Week total'];
  const rows = items.map((item) => {
    const counts = days.map((day) => plannedQuantity(item, day));
    const total = counts.reduce((sum, count) => sum + count, 0);
    return [item.name, item.unit, ...counts, total];
  });
  downloadCsv(`stocksavvy-weekly-plan-${dayLabels[0]}.csv`, headers, rows);
}
