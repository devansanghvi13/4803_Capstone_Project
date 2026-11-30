import { glowPointer } from '../helpers/glowPointer';
import { useSlideshow } from '../helpers/useSlideshow';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { heroSlides } from '../helpers/heroSlides';
import SiteFooter from '../components/SiteFooter';
import SiteHeader from '../components/SiteHeader';
import { useTheme } from '../helpers/useTheme';
import Arrow from '../components/Arrow';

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
  {
    quote: 'Local events can change demand after food orders have already been placed.',
    source: 'Midtown Bakery Owner',
  },
  {
    quote: 'Sales data is available, but turning it into a preparation plan is often manual.',
    source: 'North Metro Atlanta Cafe Owner',
  },
  {
    quote: 'Different managers can make different production decisions from the same data.',
    source: 'Coffee Shop Shift Manager',
  },
  {
    quote: 'Some owners prefer selling out. Others would rather have extra on hand.',
    source: 'Buckhead Cafe Owner',
  },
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
                <li key={insight.quote}>
                  <p className="insight-quote">
                    <span className="insight-quote-mark" aria-hidden="true">“</span>
                    {insight.quote}
                    <span className="insight-quote-mark" aria-hidden="true">”</span>{' '}
                    <span className="insight-source">— {insight.source}</span>
                  </p>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Landing() {
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const { firstSlide: heroStart, activeSlide: heroIndex } = useSlideshow(heroSlides.length);
  const [theme, toggleTheme] = useTheme();
  // The preview loops on its own, except for visitors who ask for less motion: they get the still poster.
  const previewVideo = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = previewVideo.current;
    if (!video || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    video.muted = true; // React does not always render the muted attribute, and autoplay needs it
    video.play().catch(() => {});
  }, []);
  // Arriving from another page with a link like /#questions: scroll to that section
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);
  return (
    <div className={theme === 'dark' ? 'theme-dark' : undefined}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SiteHeader onLanding />
      <main id="main">
        <section className="hero wrap" aria-labelledby="hero-title">
          <div className="hero-copy">
            <h1 id="hero-title">
              Less guesswork.
              <br>
              </br>
              <em className="insight-shine">More certainty.</em>
            </h1>
            <p>
              Turn external factors into insights on what to prepare <br></br>
              so you can protect your margins and focus on your <br></br>
              <b>customers</b>.
            </p>
            <Link to='/signup' className="button button-glow" {...glowPointer}>
              Join the pilot! <Arrow />
            </Link>
            <span className="hero-note">
              Built around your business. Owned by you.
            </span>
          </div>
          <div className="hero-art" data-slide={heroIndex}>
            <div className="peach-shape" aria-hidden="true" />
            <div className="ink-shape" aria-hidden="true" />
            {heroSlides.map((slide, i) => (
              <img
                key={slide.src}
                className={`hero-photo${i === heroIndex ? ' active' : ''}`}
                src={slide.src}
                alt={slide.alt}
                width="1400"
                height="1750"
                fetchPriority={i === heroStart ? 'high' : undefined}
                loading={i === heroStart ? undefined : 'lazy'}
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
          <div>
            <h2>
              A few things
              <br />
              You might be wondering.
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
          {/* Placeholder: a muted 15 second loop of the real product (brag-output/). Swap for the live preview when it ships. */}
          <figure className="closing-video">
            <video ref={previewVideo} src="/video/daily-plan-preview.mp4" poster="/video/daily-plan-preview.jpg" muted loop playsInline preload="auto"
              aria-label="A preview of the Stocksavvy daily plan: pick an item, see how its number was made, check it against what sold" />
          </figure>
        </section>
      </main>
      <SiteFooter onLanding theme={theme} onToggleTheme={toggleTheme} />
    </div>
  );
}
