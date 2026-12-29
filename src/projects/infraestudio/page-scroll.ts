/** The screens that are a whole page going up. */
import { queryAll } from '../../scripts/lib/dom';
import { smoothstep } from '../../scripts/lib/math';
import type { Motion } from '../../scripts/scene/screen-timeline';

export function createPageScrolls(device: HTMLElement) {
  const pages = queryAll('[data-scroll]', device).map((element) => {
    const [from = 0, to = 0, by = 0] = (element.dataset['scroll'] ?? '').split(' ').map(Number);
    return { element, from, to, by };
  });

  return {
    motions: pages.map(({ from, to }): Motion => [from, to]),
    paint(u: number, still: boolean): void {
      for (const { element, from, to, by } of pages) {
        const t = smoothstep(u, from, to);
        element.style.transform = `translateY(${-(still ? Math.round(t) : t) * by}px)`;
      }
    },
  };
}
