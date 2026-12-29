/** The pages of one valuation on a device: import the links, the properties, the comparison, the conclusion. */
import { query, queryAll, setLayer } from '../../scripts/lib/dom';
import { lerp, smoothstep } from '../../scripts/lib/math';
import type { Span } from '../../scripts/scene/screen-timeline';
import { FIGURE_ZOOM, PAGE_FADES, READ, READING, ROWS, SCROLL_DOWN } from './storyboard';

const PAGES = ['import', 'properties', 'comparables', 'conclusion'];
/** px a property row rises as it arrives */
const ROW_RISE = 8;

export function createPages(device: HTMLElement, { scrollPx, zoom }: { scrollPx: number; zoom: number }) {
  const pages = PAGES.map((name) => query(`[data-page="${name}"]`, device));
  /* the "reading" and "done" captures, and on the phone their bottom bars too */
  const reads = queryAll('[data-read]', device);
  const rows = queryAll('[data-row]', device);
  const roll = query('.acm-roll', device);
  const gap = query('.acm-gap', device);
  const bar = device.querySelector<HTMLElement>('.acm-bar'); // the laptop only
  const figure = query('.acm-figure', device);

  function turnPages(u: number): void {
    const fades = PAGE_FADES.map(([from, to]) => smoothstep(u, from, to));
    pages.forEach((page, i) => {
      const entered = i === 0 ? 1 : (fades[i - 1] ?? 0);
      setLayer(page, fades[i] === 1 ? 0 : entered);
    });
  }

  function readLinks(u: number, still: boolean): void {
    const reading = smoothstep(u, ...READING);
    const done = smoothstep(u, ...READ);
    reads.forEach((capture, i) => (capture.style.opacity = (i % 2 ? done : reading).toFixed(3)));

    const each = ROWS.spread / rows.length;
    const [from, to] = ROWS.first;
    rows.forEach((row, i) => {
      const t = smoothstep(u, from + i * each, to + i * each);
      row.style.opacity = t.toFixed(3);
      row.style.transform = still ? '' : `translateY(${(1 - t) * ROW_RISE}px)`;
    });
  }

  function scrollComparison(u: number, out: number, still: boolean): void {
    const t = smoothstep(u, ...SCROLL_DOWN);
    const y = still ? (t < 0.5 ? 0 : scrollPx) : t * scrollPx;
    roll.style.transform = `translateY(${-y}px)`;
    roll.style.opacity = still ? Math.abs(2 * t - 1).toFixed(3) : '';
    if (bar) bar.style.opacity = smoothstep(y, 50, 90).toFixed(3);
    gap.style.opacity = Math.min(1, out * 5).toFixed(3);
  }

  function zoomFigure(u: number, still: boolean): void {
    const near = still ? 0 : smoothstep(u, ...FIGURE_ZOOM.in) * (1 - smoothstep(u, ...FIGURE_ZOOM.out));
    figure.style.transform = `scale(${lerp(1, zoom, near)})`;
  }

  return {
    /** when each page is on show; the last one until the review has covered it, at `end` */
    spans(end: number): Span[] {
      return pages.map((page, i) => ({
        from: PAGE_FADES[i - 1]?.[0] ?? 0,
        to: PAGE_FADES[i]?.[1] ?? end,
        imgs: queryAll<HTMLImageElement>('img', page),
      }));
    },
    /** `out`: how far the traffic light is off the screen */
    paint(u: number, out: number, still: boolean): void {
      turnPages(u);
      readLinks(u, still);
      scrollComparison(u, out, still);
      zoomFigure(u, still);
    },
  };
}
