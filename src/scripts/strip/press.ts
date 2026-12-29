/** A held pointer: what the intro pull and the film drag share. */
import type { Strip } from './strip';

/** px of movement from which a press is a drag */
export const DRAG_THRESHOLD = 6;

export interface Press {
  id: number;
  x: number;
  y: number;
  /** position of the film, or of the intro, when the press started */
  from: number;
  moved: boolean;
}

/** What a pressed pointer takes hold of. */
export interface Hold {
  down(e: PointerEvent): void;
  move(e: PointerEvent): void;
  /** True if the released pointer had dragged it. Does nothing for a pointer it does not hold. */
  up(e: PointerEvent): boolean | undefined;
}

export const pressOf = (e: PointerEvent, from: number): Press => ({
  id: e.pointerId,
  x: e.clientX,
  y: e.clientY,
  from,
  moved: false,
});

export function capture(view: HTMLElement, e: PointerEvent): void {
  view.setPointerCapture(e.pointerId);
  view.classList.add('dragging');
}

export function release(view: HTMLElement, strip: Strip): void {
  strip.hand = 'off';
  view.classList.remove('dragging');
}
