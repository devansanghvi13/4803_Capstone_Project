import { useState } from 'react';
import logo from './logo.svg';

interface ActionArrowProps {
  diagonal?: boolean;
  className?: string;
}

function Arrow({ diagonal = false, className = "" }: ActionArrowProps) {
  // Select the correct SVG path based on the diagonal prop
  const pathData = diagonal 
    ? "M7 17L17 7M7 7h10v10" // 45-degree diagonal explore arrow
    : "M4 12h15m-6-6 6 6-6 6"; // Standard horizontal get started arrow

  // Adjust hover translation: horizontal slide vs. diagonal pop
  const hoverAnimation = diagonal 
    ? "group-hover:translate-x-1 group-hover:-translate-y-1" 
    : "group-hover:translate-x-1.5";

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
  [
    'Are these real predictions?',
    'No. The preview on this page uses illustrative quantities to show how a daily plan could work. It is not connected to sales data or a forecasting model, and the quantities should not be used for purchasing or production.',
  ],
];

const answerIsOpen = false;

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [signPaused, setSignPaused] = useState(false);
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header wrap">
        <div className="header-brand">
          <img
            className="header-logo"
            src={logo}
            alt=""
            width="40"
            height="40"
          />
          <span className="wordmark" aria-label="Stocksavvy home">
            Stocksavvy<span>.</span>
          </span>
        </div>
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
          <a
            className="button button-small"
            onClick={() => setMenuOpen(false)}
          >
            Login
          </a>
        </nav>
      </header>
      <main id="main">
        <section className="hero wrap" aria-labelledby="hero-title">
          <div className="hero-copy">
            <h1 id="hero-title">
              Less guesswork.
              <br />
              Less waste.
              <br />
              <span>More growth.</span>
            </h1>
            <p>
              Turn external factors into insights on what to prepare <br></br>
              so you can protect your margins and focus on your <br></br>
              <b>customers</b>.
            </p>
            <a href="#preview" className="button">
              Get started! <Arrow />
            </a>
            <span className="hero-note">
              Built around your business. Owned by you.
            </span>
          </div>
          <div className="hero-art">
            <div className="peach-shape" aria-hidden="true" />
            <div className="blue-shape" aria-hidden="true" />
            <img
              className="hero-photo"
              src="/images/doughnuts.jpg"
              alt="A stack of freshly glazed doughnuts with chocolate drizzle and colorful sprinkles"
              width="1400"
              height="1750"
              fetchPriority="high"
            />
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

        <div className="business-strip">
          <div className="wrap business-inner">
            <span>
              Smaller businesses.
              <br />
              <strong>Better insights.</strong>
            </span>
            <button
              className="business-sign"
              onClick={() => setSignPaused(!signPaused)}
              aria-label={`${signPaused ? 'Resume' : 'Pause'} rotating business names: Restaurants, Cafés, Doughnut shops`}
              title="Click to pause or resume"
            >
              <span
                className="business-track"
                aria-hidden="true"
                style={{
                  animationPlayState: signPaused ? 'paused' : 'running',
                }}
              >
                <span>Restaurants</span>
                <span>Cafés</span>
                <span>Doughnut shops</span>
                <span>Restaurants</span>
              </span>
            </button>
          </div>
        </div>

        <section id="approach" className="section wrap approach">
          <div>
            <h2>
              You know your customers.
              <br />
              <span>Let your data help with the rest.</span>
            </h2>
          </div>
          <div className="approach-copy">
            <p>
              One day you sell out early. The next, you’re looking at leftovers.
              When every ingredient counts, “about the same as yesterday” can
              only take you so far.
            </p>
            <p>
              Stocksavvy is being built to make that daily decision clearer—with
              a forecast that brings your experience and your data to the same
              table.
            </p>
          </div>

          <div className="benefits">
            <article>
              <span className="benefit-symbol" aria-hidden="true">
                <Arrow diagonal />
              </span>
              <h3>Less left over.</h3>
              <p>
                Plan quantities around expected demand to help reduce
                overproduction and avoidable food waste.
              </p>
            </article>
            <article>
              <span className="benefit-symbol" aria-hidden="true">
                <Arrow diagonal />
              </span>
              <h3>More ready to sell.</h3>
              <p>
                Anticipate busy days before they arrive, so your customers have
                a better chance of finding their favorites.
              </p>
            </article>
            <article>
              <span className="benefit-symbol" aria-hidden="true">
                <Arrow />
              </span>
              <h3>One shared plan.</h3>
              <p>
                Give every shift a consistent starting point, with clear
                quantities and the reasoning behind them.
              </p>
            </article>
          </div>
        </section>

        <section id="questions" className="section wrap faq-section">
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
              <details key={q}>
                <summary>
                  {q}
                  <span aria-hidden="true" className="plus" />
                </summary>
                <p>{a}</p>
              </details>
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
      <footer className="wrap footer">
        <a className='logo-footer-container' href="#">
          <img
            className="footer-logo"
            src={logo}
            alt=""
          />
          <span className="wordmark">
            Stocksavvy<span>.</span>
          </span>
        </a>
      </footer>
    </>
  );
}
