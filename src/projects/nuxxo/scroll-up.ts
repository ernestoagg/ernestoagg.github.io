/**
 * Moves `element` up by `t` of `px`. With reduced motion it fades out, jumps and fades back in.
 * Returns the distance applied.
 */
export function scrollUp(element: HTMLElement, t: number, px: number, still: boolean): number {
  const y = still ? (t < 0.5 ? 0 : px) : t * px;
  element.style.transform = `translateY(${-y}px)`;
  element.style.opacity = still ? Math.abs(2 * t - 1).toFixed(3) : '';
  return y;
}
