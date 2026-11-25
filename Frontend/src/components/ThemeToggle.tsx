import { useRef } from 'react';
import type { Theme } from '../helpers/useTheme';

// A glass switch in two colors: a matte black knob on cream for light, a cream knob on matte black
// for dark. The page changes theme in a circle that grows out from it.
export default function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: (origin: HTMLElement | null) => void }) {
  const button = useRef<HTMLButtonElement>(null);
  const dark = theme === 'dark';
  return (
    <button
      ref={button}
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      className="theme-toggle"
      data-theme={theme}
      onClick={() => onToggle(button.current)}
    >
      <span className="theme-knob" aria-hidden="true" />
    </button>
  );
}
