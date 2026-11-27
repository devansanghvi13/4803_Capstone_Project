import { Link } from 'react-router-dom';
import Wordmark from './Wordmark';
import ThemeToggle from './ThemeToggle';
import type { Theme } from '../helpers/useTheme';

// Shared dark footer. The landing page links to its own sections; other pages link home.
type Props = {
  onLanding?: boolean;
  // Only pages that have a dark version pass these, and only they show the switch.
  theme?: Theme;
  onToggleTheme?: (origin: HTMLElement | null) => void;
};

export default function SiteFooter({ onLanding = false, theme, onToggleTheme }: Props) {
  return (
    <footer className="site-footer">
      <div className="wrap footer">
        <div className="footer-brand">
          <Link className="logo-footer-container" to="/">
            <img className="footer-logo" src="/images/stocksavvy-glass.png" alt="" />
            <Wordmark />
          </Link>
          <p className="footer-tagline">Clearer daily planning for independent food businesses.</p>
        </div>
        <nav className="footer-links" aria-label="Footer">
          {onLanding ? (
            <>
              <a href="#approach">Why StockSavvy</a>
              <a href="#questions">FAQs</a>
            </>
          ) : (
            <Link to="/">Home</Link>
          )}
          <Link to="/privacy">Privacy</Link>
          <Link className="footer-terms" to="/terms">Terms</Link>
        </nav>
      </div>
      <div className="wrap footer-base">
        <div className="footer-meta">
          <p className="footer-contact">
            Contact: <a href="mailto:support@trystocksavvy.com">support@trystocksavvy.com</a>
          </p>
          <span className="footer-copy">© 2026 StockSavvy</span>
        </div>
        {theme && onToggleTheme && <ThemeToggle theme={theme} onToggle={onToggleTheme} />}
        {/* A POS-receipt line item for each half of the promise: item ..... status */}
        <Link className="footer-receipt" to="/privacy">
          <span>
            Raw POS data<i aria-hidden="true" /><em>never stored</em>
          </span>
          <span>
            Weekly forecasts<i aria-hidden="true" />kept
          </span>
        </Link>
      </div>
    </footer>
  );
}
