import { useEffect, useRef, useState } from 'react';
import Count from './Count';
import DemoAssistant from './DemoAssistant';
import DemoConnect from './DemoConnect';
import type { DemoMessage } from './DemoAssistant';
import type { Sync } from './DemoConnect';
import { replyTo } from '../../helpers/landing/demoReplies';
import { breakdown, confidenceLevel, defaultSettings, planSummary, recommended, sampleItems, whyText } from '../../helpers/home/planData';
import '../../css/dailyPlanDemo.css';

export const saturday = new Date(2026, 10, 7);
export const demoItems = sampleItems.filter(item =>
  ['Butter croissant', 'Almond croissant', 'Blueberry muffin', 'Chocolate chip cookie'].includes(item.name)
);
const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
const dayOf = (index: number) => new Date(2026, 10, 7 + index);
const still = { s: 1, x: 0, y: 0 };
// The most factor rows any item shows on either day. The detail card always reserves that many, so the quantity
// buttons stay where they are whichever item is chosen.
const factorRows = Math.max(...demoItems.flatMap(item => [0, 1].map(day => breakdown(item, dayOf(day), defaultSettings).rows.length)));
const firstQuestion = 'Why is the cookie number up today?';
const secondQuestion = 'What does a game day do to my prep?';

// Where an element sits inside an ancestor, in the ancestor's own coordinates (unaffected by any transform on it)
function offsetWithin(el: HTMLElement, root: HTMLElement) {
  let x = 0, y = 0;
  for (let node: HTMLElement | null = el; node && node !== root; node = node.offsetParent as HTMLElement | null) { x += node.offsetLeft; y += node.offsetTop; }
  return { x, y };
}

type Step = { target: string; caption: string; hold: number; zoom?: number; zoomOut?: number; act: (later: (ms: number, fn: () => void) => void) => void };

// The owner's morning, in miniature and on the same numbers as the real app: connect a point of sale in one tap,
// read the answer for today, tap Why? on a number, change a quantity with your own judgment, check tomorrow, and
// ask the assistant. It plays by itself, a cursor and a caption walking through that morning, and cannot be
// touched: it is a film of the app, not a toy.
export default function DailyPlanDemo() {
  const [scene, setScene] = useState<'connect' | 'plan'>('connect');
  const [sync, setSync] = useState<Sync>({ name: null, phase: 'idle' });
  const [pos, setPos] = useState(''); // the connected point of sale
  const [dayIndex, setDayIndex] = useState(0); // 0 is today, 1 is tomorrow
  const [selectedName, setSelectedName] = useState('Butter croissant');
  const [open, setOpen] = useState(''); // the item whose Why? is open
  const [offset, setOffset] = useState<Record<string, number>>({}); // the owner's changes, per day and item
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<DemoMessage[]>([]);
  const [thinking, setThinking] = useState(false);
  const [draft, setDraft] = useState('');
  const win = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [caption, setCaption] = useState('');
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
    later(2700, () => { setPos(name); setScene('plan'); setSync({ name: null, phase: 'idle' }); });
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
    setScene('connect'); setSync({ name: null, phase: 'idle' }); setPos('');
    setDayIndex(0); setSelectedName('Butter croissant'); setOpen(''); setOffset({});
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
      setScene('plan'); setPos('Clover'); setCaption('A preview of the app, with sample data.');
      return;
    }
    if (!inView) { setCursor(c => ({ ...c, shown: false })); setCaption(''); setZoom(still); return; }
    const frameEl = zoomEl.current;
    if (!frameEl) return;
    const almond = '0:Almond croissant';
    const steps: Step[] = [
      { target: 'connect-Clover', caption: 'Connecting takes one tap. The owner picks their point of sale and approves access.', hold: 3900, zoom: 1.15, zoomOut: 600, act: () => connect('Clover') },
      { target: 'headline', caption: 'The next morning, the owner reads the answer for today.', hold: 2400, act: () => {} },
      { target: 'figures', caption: 'Two numbers: how much to prep, and how that compares with a usual Saturday.', hold: 2800, zoom: 1.25, act: () => {} },
      { target: 'why-Chocolate chip cookie', caption: 'Taps Why? on the biggest lift to see the reason.', hold: 3000, act: () => { setSelectedName('Chocolate chip cookie'); setOpen('Chocolate chip cookie'); } },
      { target: 'row-Almond croissant', caption: 'Almond croissant is a low-confidence call, so opens it.', hold: 2400, act: () => { setSelectedName('Almond croissant'); setOpen(''); } },
      { target: 'minus', caption: 'Knows Saturday mornings run slow here. Takes two off.', hold: 1500, zoom: 1.25, act: () => setOffset(o => ({ ...o, [almond]: (o[almond] ?? 0) - 1 })) },
      { target: 'minus', caption: 'Takes two off.', hold: 2200, zoom: 1.25, act: () => setOffset(o => ({ ...o, [almond]: (o[almond] ?? 0) - 1 })) },
      { target: 'tomorrow', caption: 'Then checks what tomorrow looks like.', hold: 2500, act: () => setDayIndex(1) },
      { target: 'today', caption: 'And back to today.', hold: 1900, act: () => setDayIndex(0) },
      { target: 'ask', caption: 'Then asks the assistant, in plain words, from the bubble.', hold: 1600, act: () => setChatOpen(true) },
      { target: 'chat-input', caption: 'Asks why the cookie number is up.', hold: 4700, zoom: 1.12, act: after => typeAndSend(firstQuestion, after) },
      { target: 'chat-input', caption: 'And what a game day does to the rest.', hold: 4900, zoom: 1.12, act: after => typeAndSend(secondQuestion, after) },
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
      setCaption(step.caption);
      if (!same) setZoom(still); // pull back, then move on
      if (target) {
        // Layout positions, not screen ones, so the cursor lands right even while the window is tilted
        const spot = offsetWithin(target, frameEl);
        setCursor(c => ({ x: spot.x + Math.min(target.offsetWidth * 0.55, 150), y: spot.y + target.offsetHeight * 0.55, shown: true, click: c.click }));
        if (step.zoom && !same) after(450, () => zoomOn(target, step.zoom!));
        if (step.zoomOut !== undefined) after(1000 + step.zoomOut, () => setZoom(still)); // out before the scene changes
        after(1000, () => { if (step.target !== 'headline' && step.target !== 'figures') setCursor(c => ({ ...c, click: c.click + 1 })); step.act(after); });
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
  const tabTitle = scene === 'connect' ? 'Connect your point of sale' : `Daily plan · ${dayIndex === 0 ? 'Today' : 'Tomorrow'}, ${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;

  return (
    <div ref={stage} className="plan-demo-stage">
      <section ref={win} className="plan-demo-window" role="img" aria-label="An animated preview of the app: connecting a point of sale, reading today's plan, and asking the assistant" inert>
        <div className="plan-demo-chrome">
          <div className="plan-demo-tabs" aria-hidden="true">
            <span className="plan-demo-dots"><i /><i /><i /></span>
            <span className="plan-demo-tab">
              <img src="/images/favicon-32.png" alt="" width="14" height="14" />
              <span>{tabTitle}</span>
              <b>&times;</b>
            </span>
            <span className="plan-demo-newtab">+</span>
          </div>
          <div className="plan-demo-toolbar">
            <span className="plan-demo-nav" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none"><path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <svg viewBox="0 0 24 24" fill="none"><path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <svg viewBox="0 0 24 24" fill="none"><path d="M19 12a7 7 0 1 1-2.2-5.1M19 4v4h-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
            <span className="plan-demo-omnibox">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" stroke="currentColor" strokeWidth="1.8" /><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="1.8" /></svg>
              <span>trystocksavvy.com<em>{path}</em></span>
            </span>
            <span className="plan-demo-live"><i aria-hidden="true" />Live preview · sample data</span>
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
                  <time dateTime={date.toISOString().slice(0, 10)}><span><b>{dayIndex === 0 ? 'Today' : 'Tomorrow'}</b>, {dateLabel}</span>{pos && <span className="plan-demo-pos"><i aria-hidden="true" />{pos} · synced</span>}</time>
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
                  <p className="plan-demo-drivers">{summary.drivers}</p>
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
                    const isOpen = open === row.item.name;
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
                        <button type="button" className="plan-demo-why" aria-expanded={isOpen} data-tour={`why-${row.item.name}`}>
                          Why?<span aria-hidden="true" />
                        </button>
                        <div className="plan-demo-reason" data-open={isOpen} inert={!isOpen}>
                          <div><p><strong>{row.item.confidence} confidence.</strong> {whyText(row.item, defaultSettings)}</p></div>
                        </div>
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
        {scene === 'plan' && <DemoAssistant open={chatOpen} messages={messages} thinking={thinking} draft={draft} />}
        <span className="plan-demo-cursor" aria-hidden="true" data-shown={cursor.shown} style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}>
          <svg viewBox="0 0 24 24"><path d="M5 3l14 8-6 1.8L10.5 19z" fill="#fff" stroke="#15171c" strokeWidth="1.4" strokeLinejoin="round" /></svg>
          <i key={cursor.click} className="plan-demo-ripple" />
        </span>
        </div>
        </div>
        <p className="plan-demo-hint" data-touring={caption !== ''} aria-hidden="true">{caption}</p>
      </section>
    </div>
  );
}
