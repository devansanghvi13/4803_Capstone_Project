import { useEffect } from 'react';

const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

// A load shows on the browser tab, not on the page: the page stays as it is until it is ready.
// While `active`, the tab title turns a small spinner; the title comes back when it ends.
export function useTabLoading(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const title = document.title;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    const show = () => {
      document.title = `${still ? '…' : frames[frame++ % frames.length]} Loading · Stocksavvy`;
    };
    show();
    const timer = still ? 0 : window.setInterval(show, 90);
    return () => {
      clearInterval(timer);
      document.title = title;
    };
  }, [active]);
}
