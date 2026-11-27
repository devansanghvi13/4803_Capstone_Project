import type { PointerEvent } from 'react';

function aimAtEdge(event: PointerEvent<HTMLElement>) {
  if (event.pointerType === 'touch') return;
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
  button.style.setProperty('--pointer-angle', `${Math.atan2(x, -y)}rad`);
}

export const glowPointer = {
  onPointerEnter: aimAtEdge,
  onPointerMove: aimAtEdge,
  onPointerLeave(event: PointerEvent<HTMLElement>) {
    event.currentTarget.style.removeProperty('--pointer-angle');
  },
};
