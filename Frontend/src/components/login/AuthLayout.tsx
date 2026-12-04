import { Link, Outlet, useMatch } from 'react-router-dom';
import Wordmark from '../shared/Wordmark';
import { loginSlides } from '../../helpers/login/loginSlides';
import SiteFooter from '../shared/SiteFooter';
import { useSession } from '../../helpers/login/SessionContext';
import { useTabLoading } from '../../helpers/shared/tabLoading';
import { useSlideshow } from '../../helpers/login/useSlideshow';
import '../../css/auth.css';

// The two shapes behind the pictures: a tan one and a charcoal-glass one. Each page parks them in a different corner.
const Blobs = () => (
  <div className="shape-orbit" aria-hidden="true">
    <div className="peach-shape" />
    <div className="ink-shape" />
  </div>
);

export default function AuthLayout() {
  const loginMatch = useMatch('/login');
  const signupMatch = useMatch('/signup');
  const connectMatch = useMatch('/connectPOS');
  const accountRoute = loginMatch ?? signupMatch ?? connectMatch;
  const panelClass = connectMatch ? 'auth-content account-panel' : 'auth-content account-panel credentials-panel';
  const session = useSession();
  useTabLoading(!session.sessionReady);
  const { firstSlide, activeSlide } = useSlideshow(loginSlides.length);

  return (
    <>
    <main className="auth-page wrap theme-dark">
      <Link className="header-brand" to="/" aria-label="Stocksavvy home">
        <img className="header-logo" src="/images/stocksavvy-glass.png" alt="" width="34" height="34" />
        <Wordmark />
      </Link>
      <div className="auth-layout">
        <div key={accountRoute?.pathname} className={accountRoute ? panelClass : 'auth-content'}>
          <Outlet context={session} />
        </div>
        {/* The work behind the food: prep before opening, unlike the landing page's finished dishes. */}
        {connectMatch ? (session.sessionReady && session.emailConfirmed && (
          <div className="auth-art auth-art--connect" data-slide={activeSlide} data-pose="connect">
            <Blobs />
            <div className="auth-photo-back" aria-hidden="true" />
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
        )) : (
          <div className="auth-art" data-slide={activeSlide} data-pose={signupMatch ? 'signup' : 'login'} aria-hidden="true">
            <Blobs />
            {loginSlides.map((s, i) => (
              <img
                key={s.src}
                className={`auth-photo${i === activeSlide ? ' active' : ''}`}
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
