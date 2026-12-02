import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link, useLocation } from 'react-router-dom';
import SiteFooter from '../components/shared/SiteFooter';
import SiteHeader from '../components/shared/SiteHeader';
import DailyPlanDemo from '../components/landing/DailyPlanDemo';
import { ContextSnippet, ControlSnippet, QuantitiesSnippet } from '../components/landing/LandingSnippets';
import Arrow from '../components/shared/Arrow';
import '../css/landing.css';

// Three things the plan gives you. They restate the FAQ: an informed starting point, the reasons
// behind it, and the last word with the owner. Each card is a small stack: a photo chosen for the idea
// (rain on a window, a bakery counter with its rows of labelled bread, a hand rewriting the chalkboard menu) behind a piece of the real
// product. Hover slides the front one aside so both show.
const features = [
  {
    photo: '/images/weather-rain.jpg',
    position: 'center 58%',
    snippet: <ContextSnippet />,
    label: 'Context',
    title: 'Weather, events and holidays',
    body: 'Rain after 11 AM. A home game 0.8 miles away. Each one is weighed against your own sales history.',
  },
  {
    photo: '/images/bakery-counter.jpg',
    position: 'center 62%',
    snippet: <QuantitiesSnippet />,
    label: 'Quantities',
    title: 'A number for every item',
    body: 'A recommended quantity for each item, with a confidence level so you know how much to lean on it.',
  },
  {
    photo: '/images/chalkboard-menu.jpg',
    position: 'center 58%',
    snippet: <ControlSnippet />,
    label: 'Control',
    title: 'See why, then decide',
    body: 'Each recommendation shows what drove it. Change any quantity. Your knowledge of your shop still matters.',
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
function HowItWorks(){
  return (
    <section id="how-it-works" className="howsection">
      <div className="wrap how-layout">
        <div className="how-heading">
          <h2>
            From uncertainty to 
            <br />
            <span>a daily plan.</span>
          </h2>

          <p>
            Spend less time wondering what to prepare
            and more time running your business.
          </p>

          <a href="#preview" className="text-link">
            Explore a daily plan <Arrow />
          </a>
        </div>

        <ol className="steps">
          <li>
            <span>01</span>
            <div>
              <h3>Connect your business</h3>
              <p>
                Connect your POS system or manually add your
                products and sales information.
              </p>
            </div>
          </li>

          <li>
            <span>02</span>
            <div>
              <h3>Understand your demand</h3>
              <p>
                Combine historical sales with holidays, weather,
                and events nearby.
              </p>
            </div>
          </li>

          <li>
            <span>03</span>
            <div>
              <h3>Prepare with confidence!</h3>
            </div>
            <p>
              Receive recommended quantities and make
              informed decisions about what to prepare.
            </p>
          </li>
        </ol>
      </div>
    </section>
  );
}
const samplePlans = {
  'Café' : [
    { name: 'Croissants', quantity: 48, reason: 'Morning demand' },
    { name: 'Blueberry muffins', quantity: 32, reason: 'Historical sales' },
    { name: 'Sandwiches', quantity: 24, reason: 'Lunch demand' }
  ],

  'Doughnut shop' : [
    { name: 'Glazed doughnuts', quantity: 72, reason: 'Local event' },
    { name: 'Chocolate doughnuts', quantity: 48, reason: 'Popular item' },
    { name: 'Strawberry-Filled doughnuts', quantity: 36, reason: 'Historical sales' }
  ],

  'Bakery' : [
    { name: 'Chocolate chip cookies', quantity: 96, reason: 'Heavy afternoon demand' },
    { name: 'Blueberry muffins', quantity: 32, reason: 'Morning breakfast rush' },
    { name: 'New York cheesecake', quantity: 24, reason: 'Historical weekend sales' }
  ],

};

function ProductPreview(){
  const [business, setBusiness] = 
    useState<keyof typeof samplePlans>('Café');
  
    return (
      <section id="preview" className="Section wrap">
        <div className="section-heading">
          <h2>
            Know what to prepare.
            <br />
            <span>Before the day begins.</span>
          </h2>
        </div>

        <div className="preview-layout">
          <div className="preview-copy">
            <fieldset className="business-picker">
              <legend>Choose your business type</legend>

              <div>
                {(Object.keys(samplePlans) as 
                  (keyof typeof samplePlans)[]).map((type) => (
                    <button 
                    key={type}
                    type="button"
                    aria-pressed={business === type}
                    onClick={() => setBusiness(type)}
                    >
                      {type}
                    </button>
                  ))}
              </div>
            </fieldset>

            <h3>Your day, simplified</h3>

            <p>
              Get a clear breakdown of what to prepare,
              how much to make, and what factors are influencing
              your recommendations.
            </p>

            <p>
              No complicated spreadsheets. Just actionable information
              for your everyday decisions.
            </p>

            <p className="sample-disclaimer">
              Illustrative data for demonstration purposes.
              Not a live forecast.
            </p>
          </div>

          <div className="daily-plan" aria-live="polite">
            <div className="plan-header">
              <div>
                <span>YOUR DAILY FORECAST</span>
                <h3>Today's preparation plan</h3>
              </div>

              <span className="sample-tag">Sample plan</span>
            </div>

            <div className="plan-context">
              <span>{business}</span>
              <span>Local events considered</span>
            </div>

            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Product</th>
                    <th scope="col">Prepare</th>
                  </tr>
                </thead>

                <tbody>
                  {samplePlans[business].map((item) => (
                    <tr key={item.name}>
                      <th scope="row">
                        {item.name}
                        <span>{item.reason}</span>
                      </th>
                      <td>{item.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="plan-footer">
              <span className="status-dot" />
              Recommendations can be adjusted to your needs.
            </div>
          </div>
        </div>
      </section>
    );
}

export default function Landing() {
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  // Arriving from another page with a link like /#questions: scroll to that section
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);
  return (
    <div className="theme-dark lp">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SiteHeader onLanding />
      <main id="main">
        <section className="lp-hero wrap" aria-labelledby="hero-title">
          <h1 id="hero-title">
            Less guesswork.
            <br />
            <em className="lp-gold">More certainty.</em>
          </h1>
          <p>
            Turn external factors into insights on what to prepare so you can protect your margins
            and focus on your <b>customers</b>.
          </p>
          <div className="lp-hero-ctas">
            <Link to="/signup" className="btn btn--primary btn--lg">
              Join the pilot! <Arrow className="btn-arrow" />
            </Link>
            <a href="#approach" className="btn btn--ghost btn--lg">
              What owners told us <Arrow className="btn-arrow" />
            </a>
          </div>
          <span className="lp-hero-note">Built around your business. Owned by you.</span>
          <DailyPlanDemo />
        </section>

        <section className="lp-section wrap" aria-labelledby="features-title">
          <h2 id="features-title">Every number comes with its reasons.</h2>
          <p>An informed starting point for each item. The last word is still yours.</p>
          <ul className="lp-cards">
            {features.map((feature) => (
              <li className="lp-card" key={feature.label}>
                <div className="lp-card-stage" aria-hidden="true"
                  style={{ '--photo': `url(${feature.photo})`, '--pos': feature.position } as CSSProperties}>
                  <div className="lp-photo" />
                  {feature.snippet}
                </div>
                <span className="lp-card-label">{feature.label}</span>
                <h3>{feature.title}</h3>
                <p>{feature.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <DiscoveryInsights />
        <HowItWorks />
        <ProductPreview />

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

        <section className="lp-closing wrap" aria-labelledby="closing-title">
          <h2 id="closing-title">
            You bring the passion.
            <br />
            We’ll help with the planning.
          </h2>
          <p>More informed mornings. Less unnecessary waste. More room for the business you love.</p>
          <Link to="/signup" className="btn btn--primary btn--lg">
            Join the pilot! <Arrow className="btn-arrow" />
          </Link>
        </section>
      </main>
      <SiteFooter onLanding />
    </div>
  );
}
