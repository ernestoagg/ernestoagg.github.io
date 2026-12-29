/** Dragging the film and throwing it. */
import { HIT_SPEED } from '../motion/constants';
import { PointerTrail } from '../motion/pointer-trail';
import { compressSpeed, rubberBand, undoRubberBand } from '../motion/rubber-band';
import { settleStiffness } from '../motion/spring';
import { capture, DRAG_THRESHOLD, pressOf, release, type Hold, type Press } from './press';
import type { Strip } from './strip';

/** ms after which a still finger leaves the copy clean */
const STILL_MS = 90;

interface Options {
  view: HTMLElement;
  strip: Strip;
  reducedMotion: MediaQueryList;
}

/** The finger lets the film go at `v`. */
function throwFilm(strip: Strip, v: number): void {
  const { x } = strip.motion;
  if (strip.returnFromStretch(v)) return;
  // nearly stopped, to the nearest; thrown, never backwards
  const slow = Math.abs(v) < 0.4;
  const reach = Math.round(x + (slow ? 0 : v * 0.18));
  const i = slow
    ? reach
    : v > 0
      ? Math.max(reach, Math.ceil(x - 0.001))
      : Math.min(reach, Math.floor(x + 0.001));
  const direction = Math.sign(v);
  const edge = strip.edge(direction);
  if (Math.abs(v) >= HIT_SPEED && (x + v * 0.18 - edge) * direction > 0) {
    strip.cancelArrival();
    strip.bump(edge, v);
  } else strip.goTo(i, v, settleStiffness(strip.clampFrame(i) - x, v));
}

export function createFilmDrag({ view, strip, reducedMotion }: Options): Hold {
  const trail = new PointerTrail();
  let press: Press | undefined;
  let stillTimer = 0;

  function end(e: PointerEvent, { moved, from, x }: Press): void {
    if (!moved) return strip.goTo(Math.round(strip.motion.x));
    if (reducedMotion.matches) {
      const d = e.clientX - x;
      if (Math.abs(d) > 30) strip.goTo(Math.round(from) - Math.sign(d));
      return;
    }
    throwFilm(strip, e.type === 'pointercancel' ? 0 : compressSpeed(trail.velocity(e.timeStamp)));
  }

  return {
    down(e) {
      press = pressOf(e, undoRubberBand(strip.motion.x, strip.end));
      strip.hand = 'pressing';
      trail.clear();
      trail.add(strip.motion.x, e.timeStamp);
      strip.grab();
    },

    move(e) {
      if (!press || e.pointerId !== press.id) return;
      const dx = e.clientX - press.x;
      if (!press.moved) {
        if (Math.hypot(dx, e.clientY - press.y) < DRAG_THRESHOLD) return;
        press.moved = true;
        press.x = e.clientX;
        strip.hand = 'dragging';
        capture(view, e);
        return;
      }
      // at the ends the film resists
      const x = rubberBand(press.from - dx / strip.pitch, strip.end);
      trail.add(x, e.timeStamp);
      if (reducedMotion.matches) return;
      strip.dragTo(x, trail.velocity(e.timeStamp));
      clearTimeout(stillTimer);
      stillTimer = window.setTimeout(() => {
        if (press) strip.rest();
      }, STILL_MS);
    },

    up(e) {
      if (!press || e.pointerId !== press.id) return undefined;
      const released = press;
      press = undefined;
      release(view, strip);
      end(e, released);
      return released.moved;
    },
  };
}
