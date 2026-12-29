/** Keys that go past the intro, and remembering a gesture made while the film is still being built. */

const KEYS = [' ', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageDown', 'End'];

/** Does this key go past the intro? With reduced motion, any of them. */
export function isIntroKey(e: KeyboardEvent, reducedMotion: boolean): boolean {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.key === 'Tab') return false;
  // Enter and Space on a link or a button are theirs
  if ((e.key === 'Enter' || e.key === ' ') && e.target instanceof Element && e.target.closest('a, button'))
    return false;
  return reducedMotion || KEYS.includes(e.key);
}

/** Starts listening; the returned function stops and tells whether there was a gesture. */
export function rememberEarlyGesture(view: HTMLElement, reducedMotion: MediaQueryList): () => boolean {
  let asked = false;
  const stop = new AbortController();
  const signal = stop.signal;
  const ask = (): void => void (asked = true);
  view.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      ask();
    },
    { passive: false, signal },
  );
  view.addEventListener('pointerup', ask, { signal });
  window.addEventListener(
    'keydown',
    (e) => {
      if (!isIntroKey(e, reducedMotion.matches)) return;
      e.preventDefault();
      ask();
    },
    { signal },
  );
  return () => {
    stop.abort();
    return asked;
  };
}
