import { useState } from 'react';
import { flushSync } from 'react-dom';

export type Theme = 'light' | 'dark';
const key = 'stocksavvy:theme';

// A saved choice wins; otherwise follow the device setting.
function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem(key);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch { /* Storage is optional. */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { ready: Promise<void> };
};

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  // Switches the theme. Where the browser supports it, the new theme is revealed as a circle
  // that grows out from the button; elsewhere it just switches.
  function toggleTheme(origin?: HTMLElement | null) {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    const apply = () => {
      setTheme(next);
      try { localStorage.setItem(key, next); } catch { /* Storage is optional. */ }
    };
    const doc = document as ViewTransitionDocument;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!doc.startViewTransition || reduceMotion || !origin) return apply();

    const box = origin.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    doc.startViewTransition(() => flushSync(apply)).ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 750, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    });
  }

  return [theme, toggleTheme] as const;
}
