import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Arrow from '../components/shared/Arrow';
import PageBand from '../components/workspace/PageBand';
import { usePlans } from '../helpers/home/PlanContext';
import { confidenceLevel, defaultSettings, latestWeekStart, mondayOf, recommended, sampleItems, slugOf, weekDays } from '../helpers/home/planData';
import type { Settings } from '../helpers/home/planData';
import { useStoreProfile } from '../helpers/settings/storeProfile';
import '../css/predictions.css';

const gtMiles = 0.8; // the sample's one local event
const sum = (numbers: number[]) => numbers.reduce((all, value) => all + value, 0);
const signed = (value: number) => (value > 0 ? '+' : value < 0 ? '−' : '') + Math.abs(value);
const miles = (value: number) => `${value} mi`;

export default function Predictions() {
  const { settings, saveSettings } = usePlans();
  const business = useStoreProfile().name.trim();
  const [draft, setDraft] = useState<Settings>(settings);
  const [status, setStatus] = useState('');
  const [now] = useState(() => new Date());
  const [anchor, setAnchor] = useState(() => new Date());

  useEffect(() => {
    document.title = `Predictions · ${business || 'Stocksavvy'}`;
  }, [business]);

  const weekStart = mondayOf(anchor);
  const canGoPrev = weekStart.getTime() > mondayOf(now).getTime();
  const canGoNext = weekStart.getTime() < latestWeekStart(now).getTime();
  const days = weekDays(weekStart);
  const short = (day: Date) => day.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  const dirty = JSON.stringify(draft) !== JSON.stringify(settings);
  const isDefault = JSON.stringify(draft) === JSON.stringify(defaultSettings);
  const inside = gtMiles <= draft.radius;
  const set = <K extends keyof Settings>(field: K, value: Settings[K]) => {
    setDraft(current => ({ ...current, [field]: value }));
    setStatus('');
  };

  function save() {
    if (!dirty) return;
    setStatus(saveSettings(draft) ? 'Saved. Your Daily plan now uses these settings.' : 'Could not save. Your browser may be blocking site storage.');
  }

  // The week at a glance, from the same numbers as the table. It moves as the controls on the right move.
  const dayTotals = days.map(day => sum(sampleItems.map(item => recommended(item, day, draft))));
  const weekTotal = sum(dayTotals);
  const savedTotal = sum(days.map(day => sum(sampleItems.map(item => recommended(item, day, settings)))));
  const busiest = dayTotals.indexOf(Math.max(...dayTotals));
  const weekday = (day: Date) => day.toLocaleDateString(undefined, { weekday: 'long' });

  const factors: { key: 'events' | 'weather' | 'holidays'; label: string; detail: string; works: boolean }[] = [
    { key: 'events', label: 'Local events', detail: inside ? '' : `Nearest event is ${miles(gtMiles)} away, outside your radius`, works: true },
    { key: 'weather', label: 'Weather', detail: '', works: true },
    { key: 'holidays', label: 'Holidays', detail: '', works: true },
  ];

  return (
    <>
      <header className="plan-toolbar">
        <div className="plan-heading">
          <h1 id="predictions-title">Predictions</h1>
          <span className="plan-date-label">{short(days[0])} – {short(days[6])}</span>
        </div>
        <div className="plan-date">
          <button type="button" aria-label="Previous week" disabled={!canGoPrev} onClick={() => canGoPrev && setAnchor(new Date(weekStart.getTime() - 7 * 864e5))}><Arrow className="plan-arrow-back" /></button>
          <button type="button" aria-label="Next week" disabled={!canGoNext} onClick={() => canGoNext && setAnchor(new Date(weekStart.getTime() + 7 * 864e5))}><Arrow /></button>
        </div>
      </header>
      <PageBand id="week-heading" eyebrow={`Forecast, ${short(days[0])} – ${short(days[6])}`}
        headline={<>Expect about <em>{weekTotal.toLocaleString()} units</em> this week.</>}
        detail={`${weekday(days[busiest])} is the busiest day, at ${dayTotals[busiest]}.${dirty ? ' These numbers use your unsaved settings.' : ''}`}
        figures={[
          { label: 'Units this week', value: weekTotal.toLocaleString() },
          { label: 'vs your saved settings', value: weekTotal === savedTotal ? 0 : signed(weekTotal - savedTotal), gold: weekTotal !== savedTotal },
        ]} />
    <div className="predictions">
      <div className="app-card pred-main">
        <section className="pred-chart-card" aria-labelledby="predictions-title">
          <div className="pred-table-wrap">
            <table className="pred-table">
              <thead>
                <tr>
                  <th scope="col">Item</th>
                  <th scope="col" className="pred-col-spark">7-day trend</th>
                  <th scope="col" className="pred-col-conf">Confidence</th>
                  <th scope="col" className="pred-col-num">Week total</th>
                  <th scope="col" className="pred-col-num">Change</th>
                </tr>
              </thead>
              <tbody>
                {sampleItems.map(item => {
                  const week = days.map(day => recommended(item, day, draft));
                  const was = sum(days.map(day => recommended(item, day, settings)));
                  const total = sum(week);
                  const max = Math.max(...week);
                  const changed = total !== was;
                  return (
                    <tr key={item.name}>
                      <th scope="row">
                        <Link to={'/home/' + slugOf(item.name)}>{item.name}</Link>
                        <small>{item.unit}</small>
                      </th>
                      <td className="pred-col-spark">
                        <span className="pred-spark" aria-hidden="true">
                          {week.map((value, index) => (
                            <i key={index} data-peak={value === max} style={{ height: `${(value / max) * 100}%` }} />
                          ))}
                        </span>
                      </td>
                      <td className="pred-col-conf">
                        <span className="pred-conf">
                          <span className="prep-meter" data-level={confidenceLevel[item.confidence]} aria-hidden="true"><i /><i /><i /></span>
                          {item.confidence}
                        </span>
                      </td>
                      <td className="pred-col-num"><strong>{total}</strong></td>
                      <td className="pred-col-num">
                        <span className="pred-delta" data-changed={changed}>{changed ? signed(total - was) : '—'}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="pred-controls" aria-labelledby="tune-title">
          <div className="card-heading">
            <h2 id="tune-title">Tune your predictions</h2>
          </div>

          <fieldset className="pred-factors">
            <legend>Include in predictions</legend>
            {factors.map(factor => <label key={factor.key} className="pred-switch">
              <input type="checkbox" role="switch" checked={draft[factor.key]} onChange={event => set(factor.key, event.target.checked)} />
              <i aria-hidden="true" />
              <span><strong>{factor.label}</strong>{(factor.detail || !factor.works) && <small>{factor.detail}{!factor.works && ' · no effect on your items yet'}</small>}</span>
            </label>)}
          </fieldset>

          <div className="pred-slider">
            <label htmlFor="radius">Event radius <output htmlFor="radius">{miles(draft.radius)}</output></label>
            <input id="radius" type="range" min="0.25" max="5" step="0.25" value={draft.radius} disabled={!draft.events} onChange={event => set('radius', Number(event.target.value))} />
            <small>{draft.events ? (inside ? `Counts events within ${miles(draft.radius)}.` : `Nothing counts yet: the nearest event is ${miles(gtMiles)} away.`) : 'Local events are off.'}</small>
          </div>

          <div className="pred-slider">
            <label htmlFor="buffer">Prep buffer <output htmlFor="buffer">{draft.buffer}%</output></label>
            <input id="buffer" type="range" min="0" max="20" step="1" value={draft.buffer} onChange={event => set('buffer', Number(event.target.value))} />
            <small>{draft.buffer ? `Adds ${draft.buffer}% to every number, so you run out less often.` : 'No extra. Numbers are our best estimate.'}</small>
          </div>

          <div className="pred-actions">
            <button type="button" className="btn btn--primary btn--sm" disabled={!dirty} onClick={save}>Save changes</button>
            <button type="button" className="btn btn--soft btn--sm" disabled={isDefault} onClick={() => { setDraft(defaultSettings); setStatus(''); }}>Reset to defaults</button>
            <span role="status" className="app-status">{status || (dirty ? 'You have unsaved changes.' : '')}</span>
          </div>
        </section>
      </div>
    </div>
    </>
  );
}
