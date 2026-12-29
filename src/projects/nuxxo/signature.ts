/** The signature is drawn with the scroll. */
import { query } from '../../scripts/lib/dom';
import { smoothstep } from '../../scripts/lib/math';
import { SIGNATURE, startOf } from './storyboard';

export function createSignature(dialog: HTMLDialogElement): (u: number, still: boolean) => void {
  const start = startOf('r11');
  /* hides the signature already in the capture once drawing begins */
  const cover = query('[data-cover]', dialog);
  const strokes = Object.entries(SIGNATURE).map(([name, [from, to]]) => ({
    el: query<SVGElement>(`[data-stroke="${name}"]`, dialog),
    from: start + from,
    to: start + to,
  }));

  return (u, still) => {
    cover.style.opacity = u > start + SIGNATURE.name[0] ? '1' : '0';
    for (const { el, from, to } of strokes) {
      const t = still ? (u >= to ? 1 : 0) : smoothstep(u, from, to);
      el.style.strokeDasharray = '1 1';
      el.style.strokeDashoffset = String(1 - t);
      el.style.opacity = u > from && t > 0 ? '1' : '0';
    }
  };
}
