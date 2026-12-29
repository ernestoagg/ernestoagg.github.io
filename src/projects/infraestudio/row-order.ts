/** The last row of a list goes up to the first place while the others move down one. */
import { queryAll } from '../../scripts/lib/dom';
import { smoothstep } from '../../scripts/lib/math';
import type { Motion } from '../../scripts/scene/screen-timeline';

function createReorder(element: HTMLElement) {
  const [from = 0, to = 0, aside = 0] = (element.dataset['reorder'] ?? '').split(' ').map(Number);
  const rows = queryAll('[data-row]', element).map((row) => ({
    element: row,
    y: Number(row.dataset['row']),
  }));
  const first = rows[0]?.y ?? 0;
  const second = rows[1]?.y ?? first;
  const last = rows.length - 1;

  function paint(u: number, still: boolean): void {
    const t = smoothstep(u, from, to);
    // with reduced motion there is no travel: at the end of the stretch the next capture is already there
    element.style.visibility = still || t === 0 ? 'hidden' : '';
    const step = (second - first) * t;
    rows.forEach((row, i) => {
      // the rising one goes by one side, if there is room, so as not to cover those coming down
      row.element.style.transform =
        i === last
          ? `translate(${Math.min(1, 3 * Math.sin(Math.PI * t)) * aside}px, ${(first - row.y) * t}px)`
          : `translateY(${step}px)`;
      row.element.style.zIndex = i === last ? '1' : '';
    });
  }

  return { motion: [from, to] as Motion, paint };
}

export function createRowReorders(device: HTMLElement) {
  const reorders = queryAll('[data-reorder]', device).map(createReorder);

  return {
    motions: reorders.map(({ motion }) => motion),
    paint(u: number, still: boolean): void {
      for (const reorder of reorders) reorder.paint(u, still);
    },
  };
}
