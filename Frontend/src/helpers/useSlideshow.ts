import { useEffect, useState } from 'react';

export function useSlideshow(slideCount: number) {
  const [firstSlide] = useState(() => Math.floor(Math.random() * slideCount));
  const [activeSlide, setActiveSlide] = useState(firstSlide);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setActiveSlide(index => (index + 1) % slideCount);
    }, 12500);
    return () => window.clearInterval(timer);
  }, [slideCount]);

  return { firstSlide, activeSlide };
}
