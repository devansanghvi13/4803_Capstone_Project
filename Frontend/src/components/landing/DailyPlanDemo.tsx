import { useEffect, useRef, useState } from 'react';
import Arrow from '../shared/Arrow';
import Count from './Count';
import DemoAssistant from './DemoAssistant';
import DemoCalendar from './DemoCalendar';
import DemoConnect from './DemoConnect';
import type { DemoMessage } from './DemoAssistant';
import type { Sync } from './DemoConnect';
import { demoQuestions, replyTo } from '../../helpers/landing/demoReplies';
import { breakdown, confidenceLevel, defaultSettings, likelyRange, planSummary, recommended, sampleItems } from '../../helpers/home/planData';
import type { Effect } from '../../helpers/home/planData';
import '../../css/dailyPlanDemo.css';

// The film's "today" is the next Saturday, a game day, so the date on screen is never out of date
const now = new Date();
export const saturday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ((6 - now.getDay() + 7) % 7));
// The demo's day is sunny and mild, which brings morning walk-ins: where the sample data has rain taking units off,
// the demo has sun adding as many
export const demoItems = sampleItems
  .filter(item => ['Butter croissant', 'Almond croissant', 'Blueberry muffin', 'Chocolate chip cookie'].includes(item.name))
  .map(item => ({ ...item, effects: item.effects.map((effect): Effect => (effect.key === 'rain' ? { key: 'sun', pct: Math.abs(effect.pct) } : effect)) }));
const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
const dayOf = (index: number) => new Date(saturday.getFullYear(), saturday.getMonth(), saturday.getDate() + index);
// What the weather and events line says on each day, as the app words it
const conditions = [
  { icon: '0', weather: '64°F avg · Up to 5% chance of precipitation', events: '3 in the area' },
  { icon: '1', weather: '61°F avg · Up to 10% chance of precipitation', events: '1 in the area' },
];
const BUSINESS = 'Maple Street Bakery';
const still = { s: 1, x: 0, y: 0 };
const icon = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const settingsPath = 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z';
const calPickOffset = dayOf(1).getMonth() === saturday.getMonth() ? 1 : -2;
// The most factor rows any item shows on either day. The detail card always reserves that many, so its height stays
// steady whichever item is chosen.
const factorRows = Math.max(...demoItems.flatMap(item => [0, 1].map(day => breakdown(item, dayOf(day), defaultSettings).rows.length)));

// Where an element sits inside an ancestor, in the ancestor's own coordinates (unaffected by any transform on it)
function offsetWithin(el: HTMLElement, root: HTMLElement) {
  let x = 0, y = 0;
  for (let node: HTMLElement | null = el; node && node !== root; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft + (node === el ? 0 : node.clientLeft);
    y += node.offsetTop + (node === el ? 0 : node.clientTop);
    if (node === document.body) break;
  }
  return { x, y };
}

type Step = {
  target?: string;
  point?: 'center' | 'label';
  zoom?: number;
  zoomHold?: number;
  click?: boolean;
  hold: number;
  act: (later: (ms: number, fn: () => void) => void) => void;
};

// The owner's morning, in miniature and on the same numbers as the real app: connect a point of sale in one tap,
// read the answer for today, open an item to see what is behind its number, check tomorrow, and
// ask the assistant. It plays by itself, a cursor walking through that morning, and cannot be
// touched: it is a film of the app, not a toy.
export default function DailyPlanDemo() {
  const [scene, setScene] = useState<'connect' | 'plan' | 'calendar'>('connect');
  const [sync, setSync] = useState<Sync>({ name: null, phase: 'idle' });
  const [dayIndex, setDayIndex] = useState(0); // 0 is today, 1 is tomorrow
  const [calOffset, setCalOffset] = useState(0);
  const [selectedName, setSelectedName] = useState('Butter croissant');
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<DemoMessage[]>([]);
  const [thinking, setThinking] = useState(false);
  const [draft, setDraft] = useState('');
  const win = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [cursor, setCursor] = useState({ x: 0, y: 0, shown: false, click: 0 });
  const [zoom, setZoom] = useState({ s: 1, x: 0, y: 0 }); // the camera: scale, and where the layer is shifted to
  const zoomEl = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  const date = dayOf(dayIndex);
  const weekday = date.toLocaleDateString(undefined, { weekday: 'long' });
  const dateLabel = date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });

  const summary = planSummary(demoItems, date, defaultSettings, item => recommended(item, date, defaultSettings));
  const sortedRows = [...summary.rows].sort((a, b) => b.total - a.total || a.item.name.localeCompare(b.item.name));
  const selected = demoItems.find(item => item.name === selectedName) ?? demoItems[0];
  const detail = breakdown(selected, date, defaultSettings);
  const [low, high] = likelyRange(selected, date, defaultSettings);
  const vsUsual = Math.round(summary.planTotal - summary.usualTotal);
  const biggest = sortedRows.reduce((best, row) => (row.total - row.baseline > best.change ? { name: row.item.name, change: row.total - row.baseline } : best), { name: '', change: 0 }).name;

  const headline = Math.abs(summary.pct) < 3
    ? <>A <em>usual {weekday}</em>: prep your normal amounts.</>
    : <>Prep <em>{Math.abs(summary.pct)}% {summary.pct > 0 ? 'more' : 'less'}</em> than a usual {weekday}.</>;

  const later = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Connecting a point of sale: ask for access, read the sales, then the plan appears
  function connect(name: string) {
    setSync({ name, phase: 'connecting' });
    later(1000, () => setSync({ name, phase: 'syncing' }));
    later(2500, () => { setScene('plan'); setSync({ name: null, phase: 'idle' }); });
  }

  function send(text: string) {
    const question = text.trim();
    if (!question || thinking) return;
    setMessages(current => [...current, { from: 'you', text: question }]);
    setDraft('');
    setThinking(true);
    later(850, () => { setMessages(current => [...current, { from: 'assistant', text: replyTo(question, demoItems, date) }]); setThinking(false); });
  }

  function typeDraft(text: string, after: (ms: number, fn: () => void) => void) {
    [...text].forEach((_, i) => after(i * 24, () => setDraft(text.slice(0, i + 1))));
  }

  function restart() {
    setScene('connect'); setSync({ name: null, phase: 'idle' });
    setDayIndex(0); setCalOffset(0); setSelectedName('Butter croissant');
    setChatOpen(false); setMessages([]); setThinking(false); setDraft('');
  }

  // ---- the tour ----
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.3 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The whole showcase arrives tilted back and a little small, and settles flat as it comes fully into view. Scrolling on,
  // it eases back. --enter and --leave (0 to 1) drive that in the CSS.
  useEffect(() => {
    const el = stage.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const clamp = (n: number) => Math.min(1, Math.max(0, n));
    const update = () => {
      frame = 0;
      const { top } = el.getBoundingClientRect(); // the tilt skews this a little; it only has to be close
      const vh = window.innerHeight;
      el.style.setProperty('--enter', clamp((vh * 0.92 - top) / (vh * 0.62)).toFixed(3));
      el.style.setProperty('--leave', clamp((vh * 0.1 - top) / (vh * 0.8)).toFixed(3));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(frame); };
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // No motion: hold still on the finished plan
      setScene('plan');
      return;
    }
    if (!inView) { setCursor(c => ({ ...c, shown: false })); setZoom(still); return; }
    const frameEl = zoomEl.current;
    if (!frameEl) return;
    // Only key button clicks (connecting POS, checking Tomorrow, opening Calendar, opening Assistant) get a subtle zoom push-in.
    const steps: Step[] = [
      { target: 'connect-Clover', point: 'label', zoom: 1.07, zoomHold: 600, hold: 3400, act: () => connect('Clover') },
      { hold: 1100, act: () => {} },
      { target: 'row-Chocolate chip cookie', point: 'label', hold: 1900, act: () => setSelectedName('Chocolate chip cookie') },
      { target: 'row-Almond croissant', point: 'label', hold: 1900, act: () => setSelectedName('Almond croissant') },
      { target: 'tomorrow', point: 'center', zoom: 1.07, zoomHold: 600, hold: 2300, act: () => setDayIndex(1) },
      { target: 'today', point: 'center', hold: 1700, act: () => setDayIndex(0) },
      { target: 'nav-calendar', point: 'center', zoom: 1.07, zoomHold: 600, hold: 2500, act: () => setScene('calendar') },
      { target: 'cal-day-pick', point: 'center', hold: 2400, act: () => setCalOffset(calPickOffset) },
      { target: 'nav-plan', point: 'center', hold: 1500, act: () => setScene('plan') },
      { target: 'ask', point: 'center', zoom: 1.08, zoomHold: 350, hold: 1800, act: () => setChatOpen(true) },
      { target: 'chat-suggestion-0', point: 'label', hold: 2300, act: () => send(demoQuestions[0]) },
      { target: 'chat-input', point: 'label', click: false, hold: 1450, act: after => typeDraft(demoQuestions[1], after) },
      { target: 'chat-send', point: 'center', hold: 3100, act: () => send(demoQuestions[1]) },
    ];
    const local: number[] = [];
    let alive = true;
    const after = (ms: number, fn: () => void) => { local.push(window.setTimeout(() => alive && fn(), ms)); };
    const focusPoint = (target: HTMLElement, mode: 'center' | 'label' = 'center') => {
      const spot = offsetWithin(target, frameEl);
      const dx = mode === 'label' ? Math.min(target.offsetWidth * 0.45, 130) : target.offsetWidth * 0.5;
      const dy = target.offsetHeight * 0.5;
      return { x: spot.x + dx, y: spot.y + dy };
    };
    const zoomOn = (point: { x: number; y: number }, scale: number) => {
      const w = frameEl.offsetWidth, h = frameEl.offsetHeight;
      const shift = (at: number, centre: number, size: number) => Math.min(0, Math.max(size - scale * size, at + (centre - at) * 0.25 - scale * at));
      setZoom({ s: scale, x: shift(point.x, w / 2, w), y: shift(point.y, h / 2, h) });
    };
    const go = (i: number) => {
      const step = steps[i % steps.length];
      setZoom(still);
      if (!step.target) {
        setCursor(c => ({ ...c, shown: false }));
        step.act(after);
        after(step.hold, () => run(i + 1));
        return;
      }
      const target = frameEl.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
      const clickAt = step.click === false ? 500 : 1000;
      if (target) {
        const point = focusPoint(target, step.point);
        setCursor(c => ({ x: point.x, y: point.y, shown: true, click: c.click }));
        if (step.zoom && step.click !== false) {
          after(450, () => zoomOn(point, step.zoom!));
        }
        after(clickAt, () => {
          if (step.click !== false) setCursor(c => ({ ...c, click: c.click + 1 }));
          step.act(after);
        });
        if (step.zoom && step.click !== false) {
          after(clickAt + (step.zoomHold ?? 600), () => setZoom(still));
        }
      }
      after(clickAt + step.hold, () => run(i + 1));
    };
    const run = (i: number) => {
      if (i % steps.length !== 0) return go(i);
      restart();
      setCursor(c => ({ ...c, shown: false }));
      setZoom(still);
      after(300, () => go(i));
    };
    after(550, () => run(0));
    return () => { alive = false; local.forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  const path = scene === 'connect' ? '/connectPOS' : scene === 'calendar' ? '/calendar' : '/home';
  const tabTitle = scene === 'connect'
    ? 'Connect your point of sale'
    : scene === 'calendar'
      ? `Calendar · ${BUSINESS}`
      : `Daily plan · ${dayIndex === 0 ? 'Today' : 'Tomorrow'}, ${dateLabel}`;

  return (
    <div ref={stage} className="plan-demo-stage">
      <section ref={win} className="plan-demo-window" role="img" aria-label="An animated preview of the app: connecting a point of sale, reading today's plan, and asking the assistant" inert>
        <div className="plan-demo-chrome" aria-hidden="true">
          <div className="plan-demo-tabs">
            <span className="plan-demo-lights"><i /><i /><i /></span>
            <span className="plan-demo-tab">
              <img src="/images/favicon-32.png" alt="" width="16" height="16" />
              <span>{tabTitle}</span>
              <svg viewBox="0 0 24 24" {...icon}><path d="M8 8l8 8M16 8l-8 8" /></svg>
            </span>
            <span className="plan-demo-newtab"><svg viewBox="0 0 24 24" {...icon}><path d="M12 6v12M6 12h12" /></svg></span>
          </div>
          <div className="plan-demo-toolbar">
            <span className="plan-demo-nav">
              <svg viewBox="0 0 24 24" {...icon}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
              <svg viewBox="0 0 24 24" {...icon} data-off="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              <svg viewBox="0 0 24 24" {...icon}><path d="M19 12a7 7 0 1 1-2.2-5.1M19 4v4h-4" /></svg>
            </span>
            <span className="plan-demo-omnibox">
              <span className="plan-demo-site"><svg viewBox="0 0 24 24" {...icon}><path d="M4 8h9M17 8h3M4 16h3M11 16h9M15 5v6M9 13v6" /></svg></span>
              <span className="plan-demo-url">trystocksavvy.com<em>{path}</em></span>
              <svg className="plan-demo-star" viewBox="0 0 24 24" {...icon}><path d="M12 4l2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.7-4.8 2.7 1-5.4-4-3.8 5.4-.7z" /></svg>
            </span>
            <span className="plan-demo-actions">
              <span className="plan-demo-avatar"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z" /></svg></span>
              <svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5.5" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="12" cy="18.5" r="1.7" /></svg>
            </span>
          </div>
        </div>

        <div className="plan-demo-camera">
          <div ref={zoomEl} className="plan-demo-zoom" style={{ transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.s})` }}>
            <div className="plan-demo-workspace">
              <DemoConnect sync={sync} active={scene === 'connect'} />
              <div className="demo-scene demo-shell" data-active={scene !== 'connect'} inert={scene === 'connect'}>
                <header className="plan-demo-topnav">
                  <span className="plan-demo-brand">{BUSINESS}</span>
                  <nav aria-label="Workspace preview">
                    <button type="button" data-tour="nav-plan" aria-current={scene === 'plan' ? 'page' : undefined}>Daily plan</button>
                    <button type="button" data-tour="nav-calendar" aria-current={scene === 'calendar' ? 'page' : undefined}>Calendar</button>
                  </nav>
                  <span className="plan-demo-settings" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none"><path d={settingsPath} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </span>
                </header>
                <div className="demo-shell-pages">
                  <div className="demo-page" data-active={scene === 'plan'} inert={scene !== 'plan'}>
                    <header className="plan-demo-header">
                      <div>
                        <h3>Daily plan</h3>
                        <time dateTime={date.toISOString().slice(0, 10)}><b>{dayIndex === 0 ? 'Today' : 'Tomorrow'}</b>, {dateLabel}</time>
                      </div>
                      <div className="plan-demo-controls">
                        <div className="plan-demo-seg" role="group" aria-label="Plan day">
                          <button type="button" aria-pressed={dayIndex === 0} data-tour="today">Today</button>
                          <button type="button" aria-pressed={dayIndex === 1} data-tour="tomorrow">Tomorrow</button>
                        </div>
                        <div className="plan-demo-seg" aria-hidden="true">
                          <span data-active="true">Day</span>
                          <span>Week</span>
                        </div>
                      </div>
                    </header>

                    <div className="plan-demo-band" aria-live="polite">
                      <div>
                        <p className="plan-demo-status" data-status="open"><i aria-hidden="true" />7:15 AM · Closes in 7 h 45 min</p>
                        <p className="plan-demo-headline" data-tour="headline">{headline}</p>
                        <ul className="plan-demo-chips">
                          <li data-has-icon="true"><img src={`/images/weather/${conditions[dayIndex].icon}.png`} alt="" width="15" height="15" /><b>Weather forecast</b> {conditions[dayIndex].weather}</li>
                          <li data-pulse="true"><b>Local events</b> {conditions[dayIndex].events}</li>
                        </ul>
                      </div>
                      <dl className="plan-demo-figures">
                        <div><dt>Units to prep</dt><dd>{summary.planTotal}</dd></div>
                        <div><dt>vs usual {weekday}</dt><dd data-sign={vsUsual > 0 ? 'up' : 'flat'}>{vsUsual > 0 ? `+${vsUsual}` : vsUsual < 0 ? `−${Math.abs(vsUsual)}` : '0'}</dd></div>
                      </dl>
                    </div>

                    <div className="plan-demo-columns">
                      <section className="plan-demo-sheet" aria-label="AI Recommendations">
                        <div className="plan-demo-sheet-head">
                          <h4>AI Recommendations</h4>
                          <div className="plan-demo-sheet-tools" aria-hidden="true">
                            <span className="plan-demo-search">Search items</span>
                            <span className="plan-demo-export">
                              <svg viewBox="0 0 16 16"><path d="M8 2.5v8M5 7.5l3 3 3-3M3 13.5h10" /></svg>
                              Export
                            </span>
                          </div>
                        </div>
                        <div className="plan-demo-thead" aria-hidden="true">
                          <span>Item</span>
                          <span>Recommended<small>change vs usual</small></span>
                          <span>Confidence</span>
                        </div>
                        <div className="plan-demo-list" role="group" aria-label="What to prepare">
                          {sortedRows.map(row => {
                            const quantity = row.total;
                            const delta = row.total - row.baseline;
                            return (
                              <div className="plan-demo-item" key={row.item.name} data-selected={row.item.name === selectedName}>
                                <button type="button" className="plan-demo-row" aria-pressed={row.item.name === selectedName} aria-controls="demo-forecast" data-tour={`row-${row.item.name}`}>
                                  <span className="plan-demo-name">
                                    {row.item.name}
                                    <span className="plan-demo-sub">
                                      {row.item.unit}
                                      {row.item.name === biggest && <em>Biggest lift</em>}
                                    </span>
                                  </span>
                                  <span className="plan-demo-qty">
                                    <b><Count value={quantity} /></b>
                                    <span className="plan-demo-delta" data-sign={delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'}>{delta === 0 ? 'usual' : signed(delta)}</span>
                                  </span>
                                  <span className="plan-demo-conf">
                                    <span className="lp-meter" data-level={confidenceLevel[row.item.confidence]} aria-hidden="true"><i /><i /><i /></span>
                                    {row.item.confidence}
                                  </span>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </section>

                      <section id="demo-forecast" className="plan-demo-detail" aria-live="polite" aria-atomic="true">
                        <h4>{selected.name}</h4>
                        <div className="plan-demo-hero">
                          <div>
                            <span className="plan-demo-hero-label">Recommended</span>
                            <strong className="plan-demo-hero-num"><Count value={detail.total} /></strong>
                          </div>
                          <div className="plan-demo-hero-meta">
                            <span className="plan-demo-range">Likely range {low}–{high} {selected.unit}</span>
                            <p className="plan-demo-why">{selected.reason}</p>
                          </div>
                        </div>
                        <dl>
                          <div><dt>Typical {weekday}</dt><dd>{detail.baseline}</dd></div>
                          {detail.rows.map(row => (
                            <div key={row.label}><dt>{row.label}</dt><dd data-sign={row.delta > 0 ? 'up' : 'down'}>{signed(row.delta)}</dd></div>
                          ))}
                          {Array.from({ length: factorRows - detail.rows.length }, (_, i) => <div key={i} data-blank="true" aria-hidden="true"><dt>&nbsp;</dt></div>)}
                        </dl>
                        <span className="plan-demo-detail-more" aria-hidden="true">
                          Full history and details
                          <Arrow />
                        </span>
                      </section>
                    </div>
                  </div>
                  <DemoCalendar
                    active={scene === 'calendar'}
                    today={saturday}
                    selectedOffset={calOffset}
                    pickOffset={calPickOffset}
                  />
                </div>
              </div>
            </div>

            {scene !== 'connect' && (
              <button type="button" className="demo-bubble" data-tour="ask" aria-expanded={chatOpen} aria-controls="demo-assistant"
                aria-label={chatOpen ? 'Close assistant' : 'Open assistant'}>
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6a2.5 2.5 0 0 1-2.5 2.5H11l-4 3.5V15a2.5 2.5 0 0 1-2-2.5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
              </button>
            )}
            {scene !== 'connect' && <DemoAssistant business={BUSINESS} open={chatOpen} messages={messages} thinking={thinking} draft={draft} />}
            <span className="plan-demo-cursor" aria-hidden="true" data-shown={cursor.shown} style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}>
              <svg viewBox="0 0 24 24">
                <path
                  d="M4 2v15.5l3.8-3.7 2.8 6.2 2.3-1-2.8-6.2h5.1z"
                  fill="#111215"
                  stroke="#ffffff"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                  paintOrder="stroke"
                />
              </svg>
              <i className="plan-demo-ripple-wrap" hidden={cursor.click === 0}>
                {cursor.click > 0 && <i key={cursor.click} className="plan-demo-ripple" />}
              </i>
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
