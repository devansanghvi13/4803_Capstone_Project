import { Link, Outlet, useMatch } from 'react-router-dom';
import Wordmark from './Wordmark';
import { loginSlides } from '../helpers/heroSlides';
import SiteFooter from './SiteFooter';
import { useSession } from '../helpers/SessionContext';
import { useTabLoading } from '../helpers/tabLoading';
import { useSlideshow } from '../helpers/useSlideshow';
import '../css/auth.css';

export default function AuthLayout() {
  const loginMatch = useMatch('/login');
  const signupMatch = useMatch('/signup');
  const connectMatch = useMatch('/connectPOS');
  const accountRoute = loginMatch ?? signupMatch ?? connectMatch;
  const session = useSession();
  useTabLoading(!session.sessionReady);
  const { firstSlide, activeSlide } = useSlideshow(loginSlides.length);

  return (
    <>
    <main className="auth-page wrap">
      <Link className="header-brand" to="/" aria-label="Stocksavvy home">
        <img className="header-logo" src="/images/stocksavvy-glass.png" alt="" width="34" height="34" />
        <Wordmark />
      </Link>
      <div className="auth-layout">
        <div key={accountRoute?.pathname} className={accountRoute ? 'auth-content account-panel' : 'auth-content'}>
          <Outlet context={session} />
        </div>
        {/* The work behind the food: prep before opening, unlike the landing page's finished dishes. */}
        {connectMatch ? (
          <div className="hero-art auth-art" data-pose="connect">
            <div className="shape-orbit" aria-hidden="true">
              <div className="peach-shape" />
              <div className="ink-shape" />
            </div>
            <section className="next-card" aria-labelledby="next-title">
              <h2 id="next-title">What happens next</h2>
              <ol>
                <li className="now">
                  <h3>Connect your point of sale</h3>
                  <p>Choose where you record sales, using the options on the left.</p>
                </li>
                <li>
                  <h3>We build your forecast</h3>
                  <p>Our models read your sales and keep only the weekly predictions. Your raw data isn’t stored.</p>
                </li>
                <li>
                  <h3>We let you know</h3>
                  <p>Early forecasts may need manual tuning. We’ll tell you as soon as everything is working.</p>
                </li>
              </ol>
            </section>
          </div>
        ) : (
        <div className="hero-art auth-art" data-slide={activeSlide} data-pose={signupMatch ? 'signup' : 'login'} aria-hidden="true">
          <div className="shape-orbit">
            <div className="peach-shape" />
            <div className="ink-shape" />
          </div>
          {loginSlides.map((s, i) => (
            <img
              key={s.src}
              className={`hero-photo${i === activeSlide ? ' active' : ''}`}
              src={s.src}
              alt=""
              style={{ objectPosition: 'position' in s ? s.position : undefined }}
              width="1122"
              height="1402"
              loading={i === firstSlide ? undefined : 'lazy'}
            />
          ))}
        </div>
        )}
      </div>
    </main>
    <SiteFooter />
    </>
  );
}
