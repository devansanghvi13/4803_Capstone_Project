import { useEffect, useRef, useState } from 'react';
import Count from './Count';
import DemoAssistant from './DemoAssistant';
import DemoConnect from './DemoConnect';
import type { DemoMessage } from './DemoAssistant';
import type { Sync } from './DemoConnect';
import { demoQuestions, replyTo } from '../../helpers/landing/demoReplies';
import { breakdown, confidenceLevel, defaultSettings, planSummary, recommended, sampleItems } from '../../helpers/home/planData';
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
// The most factor rows any item shows on either day. The detail card always reserves that many, so the quantity
// buttons stay where they are whichever item is chosen.
const factorRows = Math.max(...demoItems.flatMap(item => [0, 1].map(day => breakdown(item, dayOf(day), defaultSettings).rows.length)));

// Where an element sits inside an ancestor, in the ancestor's own coordinates (unaffected by any transform on it)
function offsetWithin(el: HTMLElement, root: HTMLElement) {
  let x = 0, y = 0;
  for (let node: HTMLElement | null = el; node && node !== root; node = node.offsetParent as HTMLElement | null) { x += node.offsetLeft; y += node.offsetTop; }
  return { x, y };
}

type Step = { target: string; hold: number; zoom?: number; zoomOut?: number; act: (later: (ms: number, fn: () => void) => void) => void };

// The owner's morning, in miniature and on the same numbers as the real app: connect a point of sale in one tap,
// read the answer for today, open an item to see what is behind its number, change a quantity with your own judgment, check tomorrow, and
// ask the assistant. It plays by itself, a cursor walking through that morning, and cannot be
// touched: it is a film of the app, not a toy.
export default function DailyPlanDemo() {
  const [scene, setScene] = useState<'connect' | 'plan'>('connect');
  const [sync, setSync] = useState<Sync>({ name: null, phase: 'idle' });
  const [dayIndex, setDayIndex] = useState(0); // 0 is today, 1 is tomorrow
  const [selectedName, setSelectedName] = useState('Butter croissant');
  const [offset, setOffset] = useState<Record<string, number>>({}); // the owner's changes, per day and item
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
  const keyOf = (name: string, day = dayIndex) => `${day}:${name}`;
  const planned = (name: string, total: number) => Math.max(0, total + (offset[keyOf(name)] ?? 0));

  const summary = planSummary(demoItems, date, defaultSettings, item => planned(item.name, recommended(item, date, defaultSettings)));
  const selected = demoItems.find(item => item.name === selectedName) ?? demoItems[0];
  const detail = breakdown(selected, date, defaultSettings);
  const change = offset[keyOf(selected.name)] ?? 0;
  const selectedPlanned = planned(selected.name, detail.total);
  const maxPlanned = Math.max(...summary.rows.map(row => planned(row.item.name, row.total)), 1);
  const vsUsual = Math.round(summary.planTotal - summary.usualTotal);
  const biggest = summary.rows.reduce((best, row) => (row.total - row.baseline > best.change ? { name: row.item.name, change: row.total - row.baseline } : best), { name: '', change: 0 }).name;

  const headline = Math.abs(summary.pct) < 3
    ? <>A <em>usual {weekday}</em>: prep your normal amounts.</>
    : <>Prep <em>{Math.abs(summary.pct)}% {summary.pct > 0 ? 'more' : 'less'}</em> than a usual {weekday}.</>;

  const later = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Connecting a point of sale: ask for access, read the sales, then the plan appears
  function connect(name: string) {
    setSync({ name, phase: 'connecting' });
    later(1000, () => setSync({ name, phase: 'syncing' }));
    later(2700, () => { setScene('plan'); setSync({ name: null, phase: 'idle' }); });
  }

  function send(text: string) {
    const question = text.trim();
    if (!question || thinking) return;
    setMessages(current => [...current, { from: 'you', text: question }]);
    setDraft('');
    setThinking(true);
    later(850, () => { setMessages(current => [...current, { from: 'assistant', text: replyTo(question, demoItems, date) }]); setThinking(false); });
  }

  function typeAndSend(text: string, after: (ms: number, fn: () => void) => void) {
    [...text].forEach((_, i) => after(i * 30, () => setDraft(text.slice(0, i + 1))));
    after(text.length * 30 + 300, () => send(text));
  }

  function restart() {
    setScene('connect'); setSync({ name: null, phase: 'idle' });
    setDayIndex(0); setSelectedName('Butter croissant'); setOffset({});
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
    const almond = '0:Almond croissant';
    const steps: Step[] = [
      { target: 'connect-Clover', hold: 3900, zoom: 1.15, zoomOut: 600, act: () => connect('Clover') },
      { target: 'headline', hold: 2400, act: () => {} },
      { target: 'conditions', hold: 3000, zoom: 1.3, act: () => {} },
      { target: 'figures', hold: 2800, zoom: 1.25, act: () => {} },
      { target: 'row-Chocolate chip cookie', hold: 3000, act: () => setSelectedName('Chocolate chip cookie') },
      { target: 'row-Almond croissant', hold: 2400, act: () => setSelectedName('Almond croissant') },
      { target: 'minus', hold: 1500, zoom: 1.25, act: () => setOffset(o => ({ ...o, [almond]: (o[almond] ?? 0) - 1 })) },
      { target: 'minus', hold: 2200, zoom: 1.25, act: () => setOffset(o => ({ ...o, [almond]: (o[almond] ?? 0) - 1 })) },
      { target: 'tomorrow', hold: 2500, act: () => setDayIndex(1) },
      { target: 'today', hold: 1900, act: () => setDayIndex(0) },
      { target: 'ask', hold: 1600, act: () => setChatOpen(true) },
      { target: 'chat-input', hold: 4700, zoom: 1.12, act: after => typeAndSend(demoQuestions[0], after) },
      { target: 'chat-input', hold: 4900, zoom: 1.12, act: after => typeAndSend(demoQuestions[1], after) },
    ];
    const local: number[] = [];
    let alive = true;
    const after = (ms: number, fn: () => void) => { local.push(window.setTimeout(() => alive && fn(), ms)); };
    // A gentle push in on an element. The layer is scaled and shifted in one move, so it glides rather than swings. The
    // shift draws the element part of the way to the middle, but never so far that the edge of the layer shows.
    // Only the moments that matter get it: connecting, the two numbers, changing a quantity, the assistant.
    const zoomOn = (target: HTMLElement, scale: number) => {
      const spot = offsetWithin(target, frameEl);
      const w = frameEl.offsetWidth, h = frameEl.offsetHeight;
      const tx = spot.x + target.offsetWidth / 2, ty = spot.y + target.offsetHeight / 2;
      const shift = (at: number, centre: number, size: number) => Math.min(0, Math.max(size - scale * size, at + (centre - at) * 0.45 - scale * at));
      setZoom({ s: scale, x: shift(tx, w / 2, w), y: shift(ty, h / 2, h) });
    };
    const go = (i: number) => {
      const step = steps[i % steps.length];
      const same = i > 0 && steps[(i - 1) % steps.length].target === step.target; // stay zoomed between steps on the same thing
      const target = frameEl.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
      if (!same) setZoom(still); // pull back, then move on
      if (target) {
        // Layout positions, not screen ones, so the cursor lands right even while the window is tilted
        const spot = offsetWithin(target, frameEl);
        setCursor(c => ({ x: spot.x + Math.min(target.offsetWidth * 0.55, 150), y: spot.y + target.offsetHeight * 0.55, shown: true, click: c.click }));
        if (step.zoom && !same) after(450, () => zoomOn(target, step.zoom!));
        if (step.zoomOut !== undefined) after(1000 + step.zoomOut, () => setZoom(still)); // out before the scene changes
        after(1000, () => { if (!['headline', 'conditions', 'figures'].includes(step.target)) setCursor(c => ({ ...c, click: c.click + 1 })); step.act(after); });
      }
      after(1000 + step.hold, () => run(i + 1));
    };
    const run = (i: number) => {
      if (i % steps.length !== 0) return go(i);
      restart(); // each round starts from the connect page again
      after(150, () => go(i));
    };
    after(700, () => run(0));
    return () => { alive = false; local.forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  const path = scene === 'connect' ? '/connectPOS' : '/home';
  const tabTitle = scene === 'connect' ? 'Connect your point of sale' : `Daily plan · ${dayIndex === 0 ? 'Today' : 'Tomorrow'}, ${dateLabel}`;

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
          <div className="demo-scene" data-active={scene === 'plan'} inert={scene !== 'plan'}>
              <header className="plan-demo-header">
                <div>
                  <h3>Daily plan</h3>
                  <time dateTime={date.toISOString().slice(0, 10)}><span><b>{dayIndex === 0 ? 'Today' : 'Tomorrow'}</b>, {dateLabel}</span></time>
                </div>
                <div className="plan-demo-controls">
                  <div className="plan-demo-days" role="group" aria-label="Plan day">
                    <button type="button" aria-pressed={dayIndex === 0} data-tour="today">Today</button>
                    <button type="button" aria-pressed={dayIndex === 1} data-tour="tomorrow">Tomorrow</button>
                  </div>
                </div>
              </header>

              <div className="plan-demo-band" aria-live="polite">
                <div>
                  <p className="plan-demo-status"><i aria-hidden="true" />{dayIndex === 0 ? '6:42 AM · Opens at 7:00 AM' : `Planning ahead for ${weekday}`}</p>
                  <p className="plan-demo-headline" data-tour="headline">{headline}</p>
                  <p className="plan-demo-chips" data-tour="conditions">
                    <span><img src={`/images/weather/${conditions[dayIndex].icon}.png`} alt="" width="16" height="16" /><b>Weather forecast:</b> {conditions[dayIndex].weather}</span>
                    <span><i aria-hidden="true" /><b>Local events:</b> {conditions[dayIndex].events}</span>
                  </p>
                </div>
                <dl className="plan-demo-figures" data-tour="figures">
                  <div><dt>Units to prep</dt><dd><Count value={summary.planTotal} /></dd></div>
                  <div><dt>vs usual {weekday}</dt><dd className="demo-gold">{vsUsual > 0 ? '+' : vsUsual < 0 ? '−' : ''}<Count value={Math.abs(vsUsual)} /></dd></div>
                </dl>
              </div>

              <div className="plan-demo-columns">
                <div className="plan-demo-list" role="group" aria-label="What to prepare">
                  {summary.rows.map(row => {
                    const quantity = planned(row.item.name, row.total);
                    const delta = row.total - row.baseline;
                    return (
                      <div className="plan-demo-item" key={row.item.name} data-selected={row.item.name === selectedName}>
                        <button type="button" className="plan-demo-row" aria-pressed={row.item.name === selectedName} aria-controls="demo-forecast" data-tour={`row-${row.item.name}`}>
                          <span className="plan-demo-name">
                            {row.item.name}
                            {row.item.name === biggest && <em>Biggest lift</em>}
                          </span>
                          <span className="plan-demo-qty">
                            <b><Count value={quantity} /></b>
                            <span className="plan-demo-delta" data-sign={delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'}>{delta === 0 ? 'usual' : signed(delta)}</span>
                            <span className="plan-demo-bar-track" aria-hidden="true"><i style={{ width: `${(quantity / maxPlanned) * 100}%` }} /></span>
                          </span>
                          <span className="lp-meter" data-level={confidenceLevel[row.item.confidence]} aria-hidden="true"><i /><i /><i /></span>
                        </button>
                      </div>
                    );
                  })}
                </div>

                <section id="demo-forecast" className="plan-demo-detail" aria-live="polite" aria-atomic="true">
                  <h4>{selected.name}</h4>
                  <div className="plan-demo-total">
                    <strong className="demo-gold"><Count value={selectedPlanned} /></strong> {selected.unit} to prepare
                  </div>
                  <dl>
                    <div><dt>Typical {weekday}</dt><dd>{detail.baseline}</dd></div>
                    {detail.rows.map(row => (
                      <div key={row.label}><dt>{row.label}</dt><dd data-sign={row.delta > 0 ? 'up' : 'down'}>{signed(row.delta)}</dd></div>
                    ))}
                    {Array.from({ length: factorRows - detail.rows.length }, (_, i) => <div key={i} data-blank="true" aria-hidden="true"><dt>&nbsp;</dt></div>)}
                    <div data-blank={change === 0} aria-hidden={change === 0}><dt>Your change</dt><dd data-sign={change > 0 ? 'up' : 'down'}>{signed(change)}</dd></div>
                  </dl>
                  <div className="plan-demo-stepper">
                    <span>Your quantity</span>
                    <button type="button" data-tour="minus" aria-label={`Less ${selected.name}`}>&minus;</button>
                    <output>{selectedPlanned}</output>
                    <button type="button" data-tour="plus" aria-label={`More ${selected.name}`}>+</button>
                  </div>
                  <p className="plan-demo-saved" role="status">
                    {change === 0 ? 'Matches the recommendation.' : `Saved. Your quantity is ${selectedPlanned}, ${change > 0 ? 'up' : 'down'} from ${detail.total}.`}
                  </p>
                </section>
              </div>
          </div>
        </div>

        {scene === 'plan' && (
          <button type="button" className="demo-bubble" data-tour="ask" aria-expanded={chatOpen} aria-controls="demo-assistant"
            aria-label={chatOpen ? 'Close assistant' : 'Open assistant'}>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6a2.5 2.5 0 0 1-2.5 2.5H11l-4 3.5V15a2.5 2.5 0 0 1-2-2.5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
          </button>
        )}
        {scene === 'plan' && <DemoAssistant business={BUSINESS} open={chatOpen} messages={messages} thinking={thinking} draft={draft} />}
        <span className="plan-demo-cursor" aria-hidden="true" data-shown={cursor.shown} style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}>
          <svg viewBox="0 0 24 24"><path d="M5 3l14 8-6 1.8L10.5 19z" fill="#fff" stroke="#15171c" strokeWidth="1.4" strokeLinejoin="round" /></svg>
          <i key={cursor.click} className="plan-demo-ripple" />
        </span>
        </div>
        </div>
      </section>
    </div>
  );
}
