/** The screens longer than the phone: the car page, the booking summary and the rental details. */
import { smoothstep } from '../../scripts/lib/math';
import type { Layer } from './screen-stack';

/** as written by AppScreen.astro: from, to (story units since the screen entered) and points */
type ScrollStep = readonly [from: number, to: number, points: number];

function createLongScreen({ el, at }: Layer) {
  const steps: ScrollStep[] = JSON.parse(el.dataset['scroll'] ?? '[]');
  const long = el.querySelector<HTMLElement>('.nx-long');
  const title = el.querySelector<HTMLElement>('[data-title]');

  return (u: number, still: boolean): void => {
    if (!long) return;
    let y = 0;
    let dim = 1;
    for (const [from, to, points] of steps) {
      const t = smoothstep(u, at + from, at + to);
      y += still ? (t < 0.5 ? 0 : points) : t * points;
      /* the jump is covered only halfway: otherwise the screen would stay blank for long */
      if (still) dim = Math.min(dim, Math.abs(t - 0.5) * 8);
    }
    long.style.transform = `translateY(${-y}px)`;
    long.style.opacity = still ? dim.toFixed(3) : '';
    if (title) title.style.opacity = smoothstep(y, 330, 380).toFixed(3);
  };
}

export function createLongScreens(layers: Layer[]): (u: number, still: boolean) => void {
  const screens = layers.filter((layer) => layer.scrolls).map(createLongScreen);
  return (u, still) => {
    for (const paint of screens) paint(u, still);
  };
}
