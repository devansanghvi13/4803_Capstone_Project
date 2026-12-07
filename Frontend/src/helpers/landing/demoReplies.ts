import { breakdown, defaultSettings, recommended } from '../home/planData';
import type { Item } from '../home/planData';

// What the assistant says in the landing demo. These are not a model's answers: they are built from the same
// sample numbers as the plan on screen, and written the way the real assistant answers (short, with bold
// numbers and bullets), so the demo always agrees with the plan.
export const demoQuestions = [
  'What should I prepare this week?',
  'How should the weather change my prep?',
  'Is anything nearby that could affect this weekend?',
];

const dayAfter = (day: Date, days: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);

export function replyTo(question: string, items: Item[], day: Date): string {
  if (/weather|rain|sun/i.test(question)) {
    const lifts = items
      .map(item => ({ name: item.name, units: Math.round((breakdown(item, day, defaultSettings).baseline * (item.effects.find(effect => effect.key === 'sun')?.pct ?? 0)) / 100) }))
      .filter(lift => lift.units !== 0)
      .sort((a, b) => b.units - a.units);
    const weekday = day.toLocaleDateString(undefined, { weekday: 'long' });
    return `${weekday} looks sunny and mild, so lean up a little:\n\n${lifts.map(lift => `- **${lift.name}:** +${lift.units}`).join('\n')}\n\nSunny mornings have brought more walk-in customers.`;
  }

  // The three biggest items for the week starting on `day`, as units a day
  const perDay = (item: Item) => Math.round(Array.from({ length: 7 }, (_, index) => recommended(item, dayAfter(day, index), defaultSettings)).reduce((sum, units) => sum + units, 0) / 7);
  const biggest = items.map(item => ({ name: item.name, units: perDay(item) })).sort((a, b) => b.units - a.units).slice(0, 3);
  return `Your three biggest items this week:\n\n${biggest.map(item => `- **${item.name}:** about ${item.units} a day`).join('\n')}\n\nWant a specific day or item?`;
}
