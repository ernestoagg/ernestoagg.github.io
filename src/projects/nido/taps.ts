/** The finger taps and filter checks that the web and the phone share. */
import { query } from '../../scripts/lib/dom';
import { pulse } from '../../scripts/lib/math';

/** Flashes each `data-tap` under `root` at its moment. */
export function createTaps(root: HTMLElement, taps: ReadonlyArray<readonly [string, number]>) {
  const found = taps.map(([name, at]) => ({ element: query(`[data-tap="${name}"]`, root), at }));
  return (s: number): void => {
    for (const { element, at } of found) element.style.opacity = pulse(s, at).toFixed(3);
  };
}
