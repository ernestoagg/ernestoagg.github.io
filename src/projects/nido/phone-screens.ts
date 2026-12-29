/** Which view the phone shows. */
import { query, setLayer } from '../../scripts/lib/dom';
import { pulse, smoothstep } from '../../scripts/lib/math';

export function createPhoneScreens(dialog: HTMLDialogElement) {
  const view = (name: string): HTMLElement => query(`[data-phone-view="${name}"]`, dialog);
  const home = view('home');
  const results = view('results');
  const map = view('map');
  const listing = view('listing');
  const preview = query('.np-preview', map);
  const mapTap = query('[data-tap="map"]', results);

  /** Beside the laptop it only shows the results. */
  function showResults(): void {
    setLayer(home, 0);
    setLayer(map, 0);
    setLayer(listing, 0);
    setLayer(results, 1);
  }

  /** On its own it walks through the whole visit: home, results, map, listing and back. */
  function walk(s: number, still: boolean): void {
    const push = smoothstep(s, 1.58, 1.76);
    const up = smoothstep(s, 1.98, 2.18);
    const open = smoothstep(s, 5.98, 6.16);
    const back = smoothstep(s, 6.68, 6.86);
    const onListing = open * (1 - back);
    setLayer(home, push < 1 ? 1 : 0, still ? '' : `translateX(${-30 * push}%)`);
    setLayer(results, still ? push : push > 0 ? 1 : 0, still ? '' : `translateX(${100 * (1 - push)}%)`);
    setLayer(
      map,
      open === 1 && back === 0 ? 0 : still ? up : up > 0 ? 1 : 0,
      still ? '' : `translateY(${100 * (1 - up)}%)`,
    );
    setLayer(
      listing,
      still ? onListing : onListing > 0 ? 1 : 0,
      still ? '' : `translateX(${100 * (1 - onListing)}%)`,
    );
    preview.style.opacity = smoothstep(s, 5.62, 5.7).toFixed(3);
    mapTap.style.opacity = pulse(s, 1.88).toFixed(3);
  }

  return { showResults, walk };
}
