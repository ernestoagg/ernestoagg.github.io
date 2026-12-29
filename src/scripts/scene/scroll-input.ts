/**
 * The stage lies over the scroller instead of inside it, so that nothing on screen moves with the scroll. The
 * wheel and fingers go through it to the scroller; what the browser would not pass on is done here: the wheel
 * over a button or link, and the scroll keys.
 */
import { readWheelDelta } from '../strip/wheel-delta';

/** px an arrow scrolls, and share of the height a page does */
const ARROW_PX = 40;
const PAGE_SHARE = 0.875;

/** How far a key scrolls; `undefined` for the keys that do not. */
function keyDistance(e: KeyboardEvent, scroller: HTMLElement): number | undefined {
  const page = scroller.clientHeight * PAGE_SHARE;
  const all = scroller.scrollHeight;
  switch (e.key) {
    case 'ArrowDown':
      return ARROW_PX;
    case 'ArrowUp':
      return -ARROW_PX;
    case 'PageDown':
      return page;
    case 'PageUp':
      return -page;
    case 'Home':
      return -all;
    case 'End':
      return all;
    case ' ':
      // on a button, the space presses it
      if (e.target instanceof HTMLButtonElement) return undefined;
      return e.shiftKey ? -page : page;
    default:
      return undefined;
  }
}

export function bindScrollInput(dialog: HTMLDialogElement, stage: HTMLElement, scroller: HTMLElement): void {
  /* until the scene is entered it does not scroll, but a script still could */
  const scrollBy = (top: number): void => {
    if (dialog.classList.contains('is-ready')) scroller.scrollBy({ top });
  };

  stage.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey) scrollBy(readWheelDelta(e, scroller.clientHeight).dy); // ctrl: browser zoom
    },
    { passive: true },
  );
  dialog.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const distance = keyDistance(e, scroller);
    if (distance === undefined) return;
    e.preventDefault();
    scrollBy(distance);
  });
}
