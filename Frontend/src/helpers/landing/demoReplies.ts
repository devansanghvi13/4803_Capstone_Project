import { breakdown, defaultSettings, effectInfo, planSummary, whyText } from '../home/planData';
import type { Item } from '../home/planData';

// What the landing demo's assistant says. These are not a model's answers: they are built from the same sample
// numbers as the plan on screen, so they always agree with it. The real assistant is a later phase.
export const demoQuestions = [
  'Why is the cookie number up today?',
  'What does a game day do to my prep?',
  'How should rain change my prep?',
];

const FIRST_WORD: [string, string][] = [['almond', 'Almond croissant'], ['butter', 'Butter croissant'], ['blueberry', 'Blueberry muffin'], ['muffin', 'Blueberry muffin'], ['cookie', 'Chocolate chip cookie'], ['chocolate', 'Chocolate chip cookie']];

export function replyTo(question: string, items: Item[], day: Date): string {
  const q = question.toLowerCase();
  const weekday = day.toLocaleDateString(undefined, { weekday: 'long' });
  const summary = planSummary(items, day, defaultSettings);
  const units = (key: 'gt' | 'rain') => summary.lifts.find(lift => lift.info.short === effectInfo[key].short)?.units ?? 0;
  const biggestFor = (key: 'gt' | 'rain') => {
    const effects = summary.rows.map(row => ({ name: row.item.name, units: Math.round((row.baseline * (row.item.effects.find(e => e.key === key)?.pct ?? 0)) / 100) }));
    return effects.sort((a, b) => Math.abs(b.units) - Math.abs(a.units))[0];
  };

  const mentioned = FIRST_WORD.find(([word]) => q.includes(word));
  const item = mentioned && items.find(candidate => candidate.name === mentioned[1]);
  if (item) {
    const detail = breakdown(item, day, defaultSettings);
    const drivers = detail.rows.map(row => `${row.label} ${row.delta > 0 ? '+' : '−'}${Math.abs(row.delta)}`).join(', ');
    return `${item.name}: ${detail.total} ${item.unit} for ${weekday}, against a typical ${detail.baseline}${drivers ? ` (${drivers})` : ''}. ${whyText(item, defaultSettings)} You can change the number any time.`;
  }
  if (/game|football|event|sell out|sells out/.test(q)) {
    const top = biggestFor('gt');
    return `The GT home game adds about ${units('gt')} units across today's plan, most of it in ${top.name.toLowerCase()} (+${top.units}). It is 0.8 miles away with a 3:30 PM kickoff.`;
  }
  if (/rain|weather/.test(q)) {
    const top = biggestFor('rain');
    return `Rain after 11 AM takes about ${Math.abs(units('rain'))} units off the plan, mostly from ${top.name.toLowerCase()} (${top.units}). Morning customers have come in lighter on wet days.`;
  }
  if (/tomorrow/.test(q)) {
    const next = planSummary(items, new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1), defaultSettings);
    return `Tomorrow comes to ${next.planTotal} units, ${Math.abs(next.pct) < 3 ? 'about a usual day' : `${Math.abs(next.pct)}% ${next.pct > 0 ? 'above' : 'below'} usual`}. Tap Tomorrow in the plan to see each item.`;
  }
  if (/pos|toast|clover|connect|sync/.test(q)) {
    return 'Your sales come from Clover or Toast. Connecting is one tap, and you approve access on their side. I keep only the weekly predictions, not your raw sales.';
  }
  if (/how many|total|prep|today|plan|units/.test(q)) {
    return `${weekday}'s plan is ${summary.planTotal} units, ${Math.abs(summary.pct) < 3 ? 'about a usual day' : `${Math.abs(summary.pct)}% ${summary.pct > 0 ? 'more' : 'less'} than usual`}. ${summary.drivers}`;
  }
  return 'In this preview I can talk through the plan on screen. Try: “Why is the cookie number up today?”';
}
