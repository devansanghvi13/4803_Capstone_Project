import type { PointerEvent } from 'react';

function edgeAngle(event: PointerEvent<HTMLElement>) {
  const button = event.currentTarget;
  const { left, top, width, height } = button.getBoundingClientRect();
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  let x = event.clientX - left - halfWidth;
  let y = event.clientY - top - halfHeight;

  // Project onto the closest edge before converting to a CSS gradient angle.
  if (halfWidth - Math.abs(x) < halfHeight - Math.abs(y)) {
    x = x < 0 ? -halfWidth : halfWidth;
  } else {
    y = y <= 0 ? -halfHeight : halfHeight;
  }
  return Math.atan2(x, -y) * 180 / Math.PI;
}

const orbits = new WeakMap<HTMLElement, { target: number; frame: number }>();
const lapDuration = 4000;

function startOrbit(event: PointerEvent<HTMLElement>) {
  if (event.pointerType === 'touch' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const button = event.currentTarget;
  const startAngle = parseFloat(getComputedStyle(button).getPropertyValue('--glow-rest')) || 0;
  const orbit = { target: edgeAngle(event), frame: 0 };
  orbits.set(button, orbit);
  button.dataset.orbit = 'running';
  button.style.setProperty('--orbit-angle', `${startAngle}deg`);
  const start = performance.now();
  let previous = startAngle;

  function tick(now: number) {
    if (!button.isConnected || orbits.get(button) !== orbit) return;
    const angle = startAngle + (now - start) / lapDuration * 360;
    // Find the next occurrence of the cursor angle after the mandatory lap.
    const earliest = Math.max(startAngle + 360, previous);
    const crossing = orbit.target + 360 * Math.ceil((earliest - orbit.target) / 360);
    if (angle >= crossing) {
      button.style.setProperty('--orbit-angle', `${crossing}deg`);
      button.dataset.orbit = 'finished';
      orbits.delete(button);
      return;
    }
    button.style.setProperty('--orbit-angle', `${angle}deg`);
    previous = angle;
    orbit.frame = requestAnimationFrame(tick);
  }
  orbit.frame = requestAnimationFrame(tick);
}

export const glowPointer = {
  onPointerEnter: startOrbit,
  onPointerMove(event: PointerEvent<HTMLElement>) {
    const orbit = orbits.get(event.currentTarget);
    if (orbit) orbit.target = edgeAngle(event);
  },
  onPointerLeave(event: PointerEvent<HTMLElement>) {
    const button = event.currentTarget;
    const orbit = orbits.get(button);
    if (orbit) cancelAnimationFrame(orbit.frame);
    orbits.delete(button);
    delete button.dataset.orbit;
  },
};
