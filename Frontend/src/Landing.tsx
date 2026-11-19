import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import logo from './logo.svg';
import Login from './Login'

interface ActionArrowProps {
  diagonal?: boolean;
  className?: string;
}

function Arrow({ diagonal = false, className = '' }: ActionArrowProps) {
  // Select the correct SVG path based on the diagonal prop
  const pathData = diagonal
    ? 'M7 17L17 7M7 7h10v10' // 45-degree diagonal explore arrow
    : 'M4 12h15m-6-6 6 6-6 6'; // Standard horizontal get started arrow

  // Adjust hover translation: horizontal slide vs. diagonal pop
  const hoverAnimation = diagonal
    ? 'group-hover:translate-x-1 group-hover:-translate-y-1'
    : 'group-hover:translate-x-1.5';

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`transition-transform duration-300 ease-out ${hoverAnimation} ${className}`}
    >
      <path
        d={pathData}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const heroSlides = [
  {
    src: '/images/doughnuts.jpg',
    alt: 'A stack of freshly glazed doughnuts with chocolate drizzle and colorful sprinkles',
  },
  {
    src: '/images/cafe.jpg',
    alt: 'A latte with leaf art beside a croissant on a café table',
  },
  {
    src: '/images/pizza.jpg',
    alt: 'A wood-fired margherita pizza with basil on a white plate',
  },
  {
    src: '/images/plating.jpg',
    alt: 'A chef plating a seafood dish in a restaurant kitchen',
  },
];

const questions = [
  [
    'Who is Stocksavvy for?',
    'Stocksavvy is being built for independent restaurants, cafés, and doughnut shops that want a more consistent way to decide how much to prepare. It is designed around the daily decisions owners and managers already make.',
  ],
  [
    'What goes into a forecast?',
    'The planned forecasting approach combines historical sales, the product and store, and the day of the week with relevant local context, such as weather, holidays, seasonal changes, and nearby events.',
  ],
  [
    'Will I still have a say in the plan?',
    'Yes. The goal is to give you an informed starting point, with recommended quantities, confidence indicators, and the main reasons behind each forecast. Your knowledge of your shop still matters.',
  ],
  [
    'Is the forecast assistant available?',
    'The conversational assistant is planned for a later phase. The initial focus is demand forecasting, local context, an events calendar, and a clear daily preparation plan.',
  ],
];

const discoveryInsights = [
  'Local events can change demand after food orders have already been placed.',
  'Sales data is available, but turning it into a preparation plan is often manual.',
  'Different managers can make different production decisions from the same data.',
  'Some owners prefer selling out. Others would rather have extra on hand.',
];

function FaqItem({
  question,
  answer,
  open,
  onToggle,
}: {
  question: string;
  answer: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <div className={`faq-item${open ? ' open' : ''}`}>
      <button type="button" aria-expanded={open} onClick={onToggle}>
        {question}
        <span aria-hidden="true" className="plus" />
      </button>
      <div className="faq-answer">
        <div>
          <p>{answer}</p>
        </div>
      </div>
    </div>
  );
}

function DiscoveryInsights() {
  const [active, setActive] = useState(false);
  const container = useRef<HTMLElement>(null);

  useEffect(() => {
    let visible = false;
    const update = () => setActive(visible && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    if (container.current) observer.observe(container.current);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  return (
    <section
      id="approach"
      className="business-strip"
      data-active={active}
      aria-labelledby="insights-title"
      ref={container}
    >
      <div className="wrap business-inner">
        <div>
          <h2 id="insights-title">
            Smaller businesses.{' '}
            <span className="insight-shine">Better insights.</span>
          </h2>
          <p>What we heard from food business owners and teams.</p>
        </div>
      </div>
      <div
        className="insights-window"
        tabIndex={0}
        role="group"
        aria-label="Customer discovery insights. Focus to pause scrolling."
      >
        <div
          className="insights-track"
          style={{
            animationPlayState: active ? 'running' : 'paused',
          }}
        >
          {[0, 1].map((copy) => (
            <ul
              className="insights-group"
              key={copy}
              aria-hidden={copy === 1 ? true : undefined}
            >
              {discoveryInsights.map((insight) => (
                <li key={insight}>{insight}</li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function App() {
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [heroIndex, setHeroIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(
      () => setHeroIndex((i) => (i + 1) % heroSlides.length),
      12500,
    );
    return () => clearInterval(id);
  }, []);
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const traceRef = useRef<HTMLDivElement>(null);
  const [traceIn, setTraceIn] = useState(false);

  // The forecast line draws itself once, the first time it scrolls into view.
  useEffect(() => {
    const el = traceRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTraceIn(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTraceIn(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);


  // The header morphs in step with scroll position (no threshold, so no snap back).
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const progress = Math.min(Math.max(window.scrollY / 80, 0), 1);
      headerRef.current?.style.setProperty('--p', progress.toFixed(3));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header wrap" ref={headerRef}>
        <a className="header-brand" href="#"> {/*This needs to change to site url*/}
          <span className="logo-glass">
            <img
              className="header-logo"
              src={logo}
              alt=""
              width="40"
              height="40"
            />
          </span>
          <span className="wordmark" aria-label="Stocksavvy home">
            Stocksavvy<span>.</span>
          </span>
        </a>
        <button
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="navigation"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>
        <nav
          id="navigation"
          className={menuOpen ? 'navigation open' : 'navigation'}
          aria-label="Main navigation"
        >
          <a href="#approach" onClick={() => setMenuOpen(false)}>
            Why Stocksavvy
          </a>
          <a href="#questions" onClick={() => setMenuOpen(false)}>
            FAQs
          </a>
          <Link className="button button-small" to='/login'>
            Login
          </Link>
        </nav>
      </header>
      <main id="main">
        <section className="hero wrap" aria-labelledby="hero-title">
          <div className="hero-copy">
            <h1 id="hero-title">
              Less guesswork.
              <br>
              </br>
                <span className="business-shine">More certainty.</span>
            </h1>
            <p>
              Turn external factors into insights on what to prepare <br></br>
              so you can protect your margins and focus on your <br></br>
              <b>customers</b>.
            </p>
            <Link to='/login' className="button">
              Get started! <Arrow />
            </Link>
            <span className="hero-note">
              Built around your business. Owned by you.
            </span>
          </div>
          <div className="hero-art" data-slide={heroIndex}>
            <div className="peach-shape" aria-hidden="true" />
            <div className="blue-shape" aria-hidden="true" />
            {heroSlides.map((slide, i) => (
              <img
                key={slide.src}
                className={`hero-photo${i === heroIndex ? ' active' : ''}`}
                src={slide.src}
                alt={slide.alt}
                width="1400"
                height="1750"
                fetchPriority={i === 0 ? 'high' : undefined}
                loading={i === 0 ? undefined : 'lazy'}
                aria-hidden={i === heroIndex ? undefined : true}
              />
            ))}
            <svg
              className="art-orbit"
              viewBox="0 0 600 620"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M530 87C368-32 42 98 29 332S346 658 552 483"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeDasharray="3 7"
              />
            </svg>
          </div>
        </section>

        <DiscoveryInsights />

        <section id="questions" className="section wrap faq-section">
          <div
            className={`forecast-trace${traceIn ? ' in' : ''}`}
            ref={traceRef}
            aria-hidden="true"
          >
            <svg viewBox="0 0 1440 150" preserveAspectRatio="none">
              <defs>
                <linearGradient id="ft-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stop-color="#7BA2E5" stop-opacity="0.09" />
                  <stop offset="1" stop-color="#7BA2E5" stop-opacity="0" />
                </linearGradient>
                <linearGradient id="ft-hi" gradientUnits="userSpaceOnUse" x1="-20" y1="0" x2="520" y2="0">
                  <stop offset="0" stop-color="#FFFFFF" stop-opacity="0" />
                  <stop offset="1" stop-color="#FFFFFF" stop-opacity="0.85" />
                </linearGradient>
                <linearGradient id="ft-past" gradientUnits="userSpaceOnUse" x1="-20" y1="0" x2="520" y2="0">
                  <stop offset="0" stop-color="#496DAC" stop-opacity="0.12" />
                  <stop offset="1" stop-color="#496DAC" stop-opacity="0.9" />
                </linearGradient>
              </defs>
              <path className="ft-area" d="M-20 95C-14 93 4 84 16 81C28 78 40 76 52 77C64 78 76 86 88 90C100 94 112 99 124 99C136 99 148 95 160 92C172 89 184 83 196 81C208 79 220 78 232 80C244 82 256 87 268 90C280 93 292 96 304 96C316 96 328 93 340 91C352 89 364 84 376 83C388 82 400 81 412 82C424 83 436 86 448 88C460 90 472 92 484 93C496 94 514 93 520 93C540 90 601 85 640 78C679 71 717 52 755 50C793 48 832 59 870 64C908 69 947 76 985 82C1023 88 1062 99 1100 100C1138 101 1177 91 1215 86C1253 81 1289 75 1330 72C1371 69 1438 67 1460 66L1460 150L-20 150Z" />
              <path className="ft-band" d="M520 89C540 86 601 79 640 71C679 63 717 43 755 40C793 37 832 47 870 51C908 55 947 61 985 66C1023 71 1062 82 1100 82C1138 82 1177 71 1215 65C1253 59 1289 52 1330 48C1371 44 1438 40 1460 38L1460 94C1438 94 1371 94 1330 96C1289 98 1253 103 1215 107C1177 111 1138 120 1100 118C1062 116 1023 105 985 98C947 91 908 83 870 77C832 71 793 59 755 60C717 61 679 79 640 85C601 91 540 95 520 97Z" />
              <path className="ft-past" d="M-20 95C-14 93 4 84 16 81C28 78 40 76 52 77C64 78 76 86 88 90C100 94 112 99 124 99C136 99 148 95 160 92C172 89 184 83 196 81C208 79 220 78 232 80C244 82 256 87 268 90C280 93 292 96 304 96C316 96 328 93 340 91C352 89 364 84 376 83C388 82 400 81 412 82C424 83 436 86 448 88C460 90 472 92 484 93C496 94 514 93 520 93" />
              <path className="ft-hi" d="M-20 95C-14 93 4 84 16 81C28 78 40 76 52 77C64 78 76 86 88 90C100 94 112 99 124 99C136 99 148 95 160 92C172 89 184 83 196 81C208 79 220 78 232 80C244 82 256 87 268 90C280 93 292 96 304 96C316 96 328 93 340 91C352 89 364 84 376 83C388 82 400 81 412 82C424 83 436 86 448 88C460 90 472 92 484 93C496 94 514 93 520 93" transform="translate(0 -1.6)" />
              <path className="ft-future" d="M520 93C540 90 601 85 640 78C679 71 717 52 755 50C793 48 832 59 870 64C908 69 947 76 985 82C1023 88 1062 99 1100 100C1138 101 1177 91 1215 86C1253 81 1289 75 1330 72C1371 69 1438 67 1460 66" />
            </svg>
            <div className="ft-today" style={{ left: '36.11%', top: '62.00%' }}>
              <span>Today</span>
            </div>
            <div className="ft-note" style={{ left: '52.43%', top: '33.33%' }}>
              <i />
              <span>Event nearby · increase staff</span>
            </div>
            <div className="ft-note" style={{ left: '76.39%', top: '66.67%' }}>
              <i />
              <span>Rain expected · prep down</span>
            </div>
          </div>
          <div>
            <h2>
              A few things
              <br />
              you might be wondering.
            </h2>
            <p>Good decisions start with good questions.</p>
          </div>
          <div className="faq-list">
            {questions.map(([q, a]) => (
              <FaqItem
                key={q}
                question={q}
                answer={a}
                open={openFaq === q}
                onToggle={() => setOpenFaq(openFaq === q ? null : q)}
              />
            ))}
          </div>
        </section>

        <section className="closing wrap">
          <div>
            <h2>
              You bring the passion.
              <br />
              We’ll help with the planning.
            </h2>
            <p>
              More informed mornings. Less unnecessary waste.
              <br />
              More room for the business you love.
            </p>
          </div>
          <a href="#preview" className="button">
            Explore a daily plan <Arrow diagonal />
          </a>
        </section>
      </main>
      <footer className="site-footer">
        <div className="wrap footer">
          <div className="footer-brand">
            <a className="logo-footer-container" href="#">
              <img className="footer-logo" src={logo} alt="" />
              <span className="wordmark">
                Stocksavvy<span>.</span>
              </span>
            </a>
            <span className="footer-copy">© 2026 Stocksavvy</span>
          </div>
          <nav className="footer-links" aria-label="Footer">
            <a href="#approach">Why Stocksavvy</a>
            <a href="#questions">FAQs</a>
            <Link to="/privacy">Privacy</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
