import { useRef } from 'react';
import type { PointerEvent } from 'react';

// A soft light that follows the mouse over an element (and, with `tilt`, a slight lean toward it).
// It sets --mx and --my (and --tx and --ty) on the element; the CSS decides what to draw with them.
export function useGlare<T extends HTMLElement>(tilt = 0) {
  const ref = useRef<T>(null);
  return {
    ref,
    onPointerMove(event: PointerEvent<T>) {
      if (event.pointerType !== 'mouse') return;
      const el = ref.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      if (tilt) {
        el.style.setProperty('--tx', `${((x - 0.5) * 3.2 * tilt).toFixed(2)}deg`);
        el.style.setProperty('--ty', `${((0.5 - y) * 2.6 * tilt).toFixed(2)}deg`);
      }
    },
    onPointerLeave() {
      if (!tilt) return;
      ref.current?.style.setProperty('--tx', '0deg');
      ref.current?.style.setProperty('--ty', '0deg');
    },
  };
}
