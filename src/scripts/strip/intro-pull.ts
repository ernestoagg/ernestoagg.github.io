/** Pulling the intro away with the mouse or a finger. */
import type { Intro } from '../intro/intro';
import { clamp } from '../lib/math';
import { capture, DRAG_THRESHOLD, pressOf, release, type Hold, type Press } from './press';
import type { Strip } from './strip';

/** share of the smaller side of the screen that goes through the whole intro */
const INTRO_PULL = 0.6;

interface Options {
  view: HTMLElement;
  strip: Strip;
  intro: Intro;
  reducedMotion: MediaQueryList;
  /** the hand has taken the intro */
  onGrab: () => void;
}

export function createIntroPull({ view, strip, intro, reducedMotion, onGrab }: Options): Hold {
  let press: Press | undefined;

  return {
    down(e) {
      onGrab();
      press = pressOf(e, intro.target);
      strip.hand = 'pulling';
    },

    /* with the finger, up or left; with the mouse, left */
    move(e) {
      if (!press || e.pointerId !== press.id) return;
      const dx = e.clientX - press.x;
      const dy = e.clientY - press.y;
      if (!press.moved) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
        press.moved = true;
        capture(view, e);
      }
      if (reducedMotion.matches) intro.complete();
      else {
        const d = e.pointerType !== 'mouse' && Math.abs(dy) > Math.abs(dx) ? -dy : -dx;
        const { width, height } = strip.viewSize;
        const travelled = clamp(press.from + d / (INTRO_PULL * Math.min(width, height)), 0, 1);
        intro.push(travelled - intro.target, e.timeStamp);
      }
      strip.wake();
    },

    up(e) {
      if (!press || e.pointerId !== press.id) return undefined;
      const { moved } = press;
      press = undefined;
      release(view, strip);
      // a tap or a click goes through it whole
      if (moved) intro.release(e.timeStamp);
      else if (e.type === 'pointerup') intro.complete();
      strip.wake();
      return moved;
    },
  };
}
