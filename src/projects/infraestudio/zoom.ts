/** A zoom at a time on the laptop screen; with reduced motion, none. */
import { query } from '../../scripts/lib/dom';
import { lerp, smoothstep } from '../../scripts/lib/math';
import { ZOOMS } from './storyboard';

export function createZoom(device: HTMLElement): (u: number, still: boolean) => void {
  const view = query('.infra-view', device);

  return (u, still) => {
    let transform = '';
    let origin = '';
    for (const [start, arrived, leaving, gone, scale, x, y] of still ? [] : ZOOMS) {
      const near = smoothstep(u, start, arrived) * (1 - smoothstep(u, leaving, gone));
      if (!near) continue;
      transform = `scale(${lerp(1, scale, near)})`;
      origin = `${x}px ${y}px`;
    }
    view.style.transformOrigin = origin;
    view.style.transform = transform;
  };
}
