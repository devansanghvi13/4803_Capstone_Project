import { glowPointer } from '../helpers/glowPointer';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Wordmark from './Wordmark';

// Shared top bar. It sits flat at the top of the page and settles into a frosted pill as you
// scroll. On the landing page the links jump to sections; on other pages they go back home first.
export default function SiteHeader({ onLanding = false }: { onLanding?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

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

  const close = () => setMenuOpen(false);
  const brand = (
    <>
      <img className="header-logo" src="/images/stocksavvy-glass.png" alt="" width="40" height="40" />
      <Wordmark label="Stocksavvy home" />
    </>
  );

  return (
    <header className="site-header wrap" ref={headerRef}>
      {onLanding ? (
        <a className="header-brand" href="#">{brand}</a>
      ) : (
        <Link className="header-brand" to="/">{brand}</Link>
      )}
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
        {onLanding ? (
          <>
            <a className="glow-pastel" {...glowPointer} href="#approach" onClick={close}>Why StockSavvy</a>
            <a className="glow-pastel" {...glowPointer} href="#questions" onClick={close}>FAQs</a>
          </>
        ) : (
          <>
            <Link className="glow-pastel" {...glowPointer} to="/#approach" onClick={close}>Why StockSavvy</Link>
            <Link className="glow-pastel" {...glowPointer} to="/#questions" onClick={close}>FAQs</Link>
          </>
        )}
        <Link className="button button-small button-glow" {...glowPointer} to="/login" onClick={close}>
          Login
        </Link>
      </nav>
    </header>
  );
}
