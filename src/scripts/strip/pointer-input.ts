/** Mouse and finger: a press takes hold of the intro while it is there, and of the film afterwards. */
import type { Intro } from '../intro/intro';
import { createFilmDrag } from './film-drag';
import { createIntroPull } from './intro-pull';
import type { Strip } from './strip';

export interface PointerInput {
  /** Whether a click is really the end of a drag (keyboard clicks have no `detail`). */
  swallows(e: MouseEvent): boolean;
}

interface Options {
  view: HTMLElement;
  strip: Strip;
  intro: Intro;
  reducedMotion: MediaQueryList;
  /** the hand has taken the intro */
  onIntroGrab: () => void;
}

export function bindPointerInput({ view, strip, intro, reducedMotion, onIntroGrab }: Options): PointerInput {
  const pull = createIntroPull({ view, strip, intro, reducedMotion, onGrab: onIntroGrab });
  const drag = createFilmDrag({ view, strip, reducedMotion });
  let dragged = false;

  function onDown(e: PointerEvent): void {
    if (!e.isPrimary || e.button !== 0) return;
    dragged = false;
    strip.cancelArrival();
    strip.settle.cancel();
    (intro.active ? pull : drag).down(e);
  }

  function onUp(e: PointerEvent): void {
    dragged = pull.up(e) ?? drag.up(e) ?? dragged;
  }

  view.addEventListener('pointerdown', onDown);
  view.addEventListener('pointermove', (e) => {
    pull.move(e);
    drag.move(e);
  });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  return { swallows: (e) => dragged && e.detail !== 0 };
}
