/**
 * No screenshot is shown before it is decoded: if the one due is not yet, the screen stays as it was and is
 * repainted when it arrives. So a sudden scroll or a slow network leave no empty or half-drawn screens.
 * Images with `data-src` are only requested when asked for.
 */

export interface ImageLoader {
  /** `urgent`: it is awaited in order to paint; the rest are requested ahead and without getting in the way */
  request(img: HTMLImageElement, urgent: boolean): void;
  /** Are they all decoded? The missing ones are requested meanwhile. */
  ready(imgs: HTMLImageElement[]): boolean;
  isDecoded(img: HTMLImageElement): boolean;
  /** how many decodes have failed so far */
  readonly failures: number;
}

/** ms before a failed image is tried again */
const RETRY_MS = 1500;

export function createImageLoader(repaint: () => void): ImageLoader {
  const decoded = new WeakSet<HTMLImageElement>();
  const pending = new WeakSet<HTMLImageElement>();
  let failures = 0;

  function onDecoded(img: HTMLImageElement): void {
    pending.delete(img);
    if (decoded.has(img)) return;
    decoded.add(img);
    // if the browser drops it from memory, have it decoded again before painting
    img.decoding = 'sync';
    repaint();
  }

  function request(img: HTMLImageElement, urgent: boolean): void {
    if (pending.has(img)) return;
    if (!img.getAttribute('src')) img.fetchPriority = urgent ? 'high' : 'low';
    const src = img.dataset['src'];
    if (src && !img.getAttribute('src')) img.src = src;
    // one that failed is requested again
    else if (img.complete && !img.naturalWidth) img.src = img.getAttribute('src')!;
    img.loading = 'eager';
    pending.add(img);
    img.decode().then(
      () => onDecoded(img),
      () => {
        if (img.complete && img.naturalWidth) return onDecoded(img);
        pending.delete(img);
        failures++;
        setTimeout(repaint, RETRY_MS);
      },
    );
  }

  return {
    request,
    ready(imgs) {
      let all = true;
      for (const img of imgs) {
        if (decoded.has(img)) continue;
        all = false;
        request(img, true);
      }
      return all;
    },
    isDecoded: (img) => decoded.has(img),
    get failures() {
      return failures;
    },
  };
}
