import { useState } from 'react';
import Count from './Count';
import { demoItems, saturday } from './DailyPlanDemo';
import { useGlare } from '../../helpers/landing/useGlare';
import { breakdown, confidenceLevel, defaultSettings, factors, likelyRange, planSummary } from '../../helpers/home/planData';

// The three feature cards, each a small working piece of the real app on the same sample numbers as the big demo.
// Each one is something the owner really does: tune what the forecast uses, read how sure it is, change a number.
const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
const item = (name: string) => demoItems.find(i => i.name === name) ?? demoItems[0];
const total = (events: boolean, weather: boolean) => planSummary(demoItems, saturday, { ...defaultSettings, events, weather }).planTotal;

// Context: tune what the forecast uses (the same switches as Predictions) and watch the plan move
export function ContextSnippet() {
  const glare = useGlare<HTMLDivElement>();
  const [weather, setWeather] = useState(true);
  const [events, setEvents] = useState(true);
  const off = total(false, false);
  const rows = [
    { key: 'weather', factor: factors[0], on: weather, flip: () => setWeather(!weather), effect: total(false, true) - off },
    { key: 'events', factor: factors[1], on: events, flip: () => setEvents(!events), effect: total(true, false) - off },
  ];
  return (
    <div className="lp-snip" {...glare}>
      {rows.map(({ key, factor, on, flip, effect }) => (
        <button type="button" className="lp-snip-toggle" key={key} aria-pressed={on} onClick={flip}>
          <span className="lp-snip-label">{factor.label}<em>{on ? 'On' : 'Off'}</em></span>
          <strong>{factor.title}</strong>
          <span className="lp-snip-detail">{factor.detail}</span>
          <span className="lp-snip-effect" data-sign={effect > 0 ? 'up' : 'down'}>{on ? `${signed(effect)} units` : 'Not used'}</span>
        </button>
      ))}
      <div className="lp-snip-foot"><span>Saturday’s plan</span><b className="demo-gold"><Count value={total(events, weather)} /></b></div>
    </div>
  );
}

// Quantities: a number for every item, and how far to lean on it
export function QuantitiesSnippet() {
  const glare = useGlare<HTMLDivElement>();
  const names = ['Butter croissant', 'Blueberry muffin', 'Almond croissant'];
  const [selected, setSelected] = useState(names[0]);
  const chosen = item(selected);
  const detail = breakdown(chosen, saturday, defaultSettings);
  const [low, high] = likelyRange(chosen, saturday, defaultSettings);
  const lean = { High: 'High confidence. Lean on it.', Medium: 'Medium confidence. A good guide.', Low: `Low confidence. ${chosen.note ?? 'Few similar days'}, so treat it as a guide.` }[chosen.confidence];
  return (
    <div className="lp-snip" {...glare}>
      <div className="lp-snip-head"><span>What to prepare</span><span>Confidence</span></div>
      {names.map(name => {
        const i = item(name);
        const quantity = breakdown(i, saturday, defaultSettings).total;
        return (
          <button type="button" className="lp-snip-pick" key={name} aria-pressed={name === selected} onClick={() => setSelected(name)}>
            <span>{name}</span>
            <b>{quantity}</b>
            <span className="lp-meter" data-level={confidenceLevel[i.confidence]} aria-hidden="true"><i /><i /><i /></span>
          </button>
        );
      })}
      <p className="lp-snip-range" key={selected} aria-live="polite"><strong>Likely range {low}–{high} {chosen.unit}.</strong> {lean} Typical Saturday: {detail.baseline}.</p>
    </div>
  );
}

// Control: see why a number is what it is, then change it
export function ControlSnippet() {
  const glare = useGlare<HTMLDivElement>();
  const i = item('Butter croissant');
  const { baseline, rows, total: rec } = breakdown(i, saturday, defaultSettings);
  const [change, setChange] = useState(0);
  const quantity = Math.max(0, rec + change);
  return (
    <div className="lp-snip" {...glare}>
      <strong>{i.name}</strong>
      <div className="lp-snip-total"><b className="demo-gold"><Count value={quantity} /></b> {i.unit} to prepare</div>
      <dl>
        <div><dt>Typical Saturday</dt><dd>{baseline}</dd></div>
        {rows.map(row => <div key={row.label}><dt>{row.label}</dt><dd data-sign={row.delta > 0 ? 'up' : 'down'}>{signed(row.delta)}</dd></div>)}
        {change !== 0 && <div><dt>Your change</dt><dd data-sign={change > 0 ? 'up' : 'down'}>{signed(change)}</dd></div>}
      </dl>
      <div className="lp-snip-step">
        <span>{change === 0 ? 'Your quantity' : `Saved: ${signed(change)} from ${rec}`}</span>
        <button type="button" aria-label="Less" onClick={() => setChange(change - 1)} disabled={quantity <= 0}>&minus;</button>
        <output>{quantity}</output>
        <button type="button" aria-label="More" onClick={() => setChange(change + 1)}>+</button>
      </div>
    </div>
  );
}
