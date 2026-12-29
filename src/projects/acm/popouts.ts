/** A piece of the screen that flies out to be read, and its text being written. */
import { query, queryAll, setLayer } from '../../scripts/lib/dom';
import { clamp, lerp, smoothstep } from '../../scripts/lib/math';
import { deferredImages, requestImages } from '../../scripts/scene/screen-stack';

/** where it is on the screen, in px from the centre of the viewport, and how it ends up, centred */
export interface Flight {
  from: { x: number; y: number; width: number };
  width: number;
  y: number;
}

export function createPopout(dialog: HTMLDialogElement, name: string) {
  const element = query(`[data-popout="${name}"]`, dialog);
  const pending = deferredImages(element);
  const lines = queryAll('[data-line]', element).map((line) => ({
    line,
    clip: (line.dataset['line'] ?? '').split(' ').map(Number),
  }));

  return {
    images: queryAll<HTMLImageElement>('img', element),
    request: (): void => requestImages(pending),
    hide: (): void => setLayer(element, 0),
    /** `t`: 0..1 out of the screen. With reduced motion it only appears. */
    fly(t: number, { from, width, y }: Flight, veil: number, still: boolean): void {
      const travel = still ? 1 : smoothstep(t, 0.2, 1);
      element.style.width = `${width}px`;
      setLayer(
        element,
        Math.min(1, t * 5) * veil,
        `translate(-50%, -50%) translate(${(1 - travel) * from.x}px, ${lerp(from.y, y, travel)}px) scale(${lerp(from.width / width, 1, travel)})`,
      );
    },
    /** Line by line, between `start` and `end`. */
    write(u: number, [start, end]: readonly [number, number], still: boolean): void {
      const each = (end - start) / lines.length;
      lines.forEach(({ line, clip: [top = 0, right = 0, bottom = 0, left = 0] }, i) => {
        const t = still ? (u >= start ? 1 : 0) : clamp((u - start - i * each) / each, 0, 1);
        const hidden = right + (1 - t) * (100 - left - right);
        line.style.clipPath = `inset(${top}% ${hidden}% ${bottom}% ${left}%)`;
      });
    },
  };
}
