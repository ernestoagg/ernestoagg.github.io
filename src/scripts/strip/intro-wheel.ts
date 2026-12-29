/** The wheel while the intro is on, and the rest of the gesture that went past it. */
import type { Intro } from '../intro/intro';
import type { WheelGesture, WheelSample } from '../motion/wheel-gesture';
import type { Strip } from './strip';

/** wheel px that go through the whole intro */
const INTRO_TRAVEL_PX = 700;
/** ms without events after which the hand has stopped */
const PAUSE_MS = 120;

interface Options {
  gesture: WheelGesture;
  intro: Intro;
  strip: Strip;
  reducedMotion: MediaQueryList;
}

export function createIntroWheel({ gesture, intro, strip, reducedMotion }: Options) {
  /** the rest of the gesture that passed the intro, inertia included: it is not the strip's */
  let tail: { t: number; peak: number } | undefined;

  /** Handles one sample with an axis; `false` if the intro waits for more. */
  function push(sample: WheelSample, d: number): boolean {
    if (reducedMotion.matches || (sample.notch && d > 0)) {
      strip.settle.cancel();
      intro.complete();
    } else if (sample.notch) {
      strip.settle.cancel();
      intro.back();
    } else if (intro.push(d / INTRO_TRAVEL_PX, sample.t)) strip.settle.cancel();
    else {
      const t = sample.t;
      strip.settle.schedule(PAUSE_MS, () => {
        if (intro.release(t)) gesture.drop();
      });
      strip.wake();
      return false;
    }
    return true;
  }

  return {
    /** Is this still the push that passed the intro? While it does not ease off, it is. */
    swallows(sample: WheelSample): boolean {
      if (!tail) return false;
      const f = Math.max(Math.abs(sample.dx), Math.abs(sample.dy));
      if (!sample.notch && sample.t - tail.t < 160 && f > tail.peak * 0.6) {
        tail = { t: sample.t, peak: Math.max(tail.peak, f) };
        gesture.read(sample);
        gesture.drop();
        return true;
      }
      // later `WheelGesture` tells it apart
      tail = undefined;
      return false;
    },

    feed(raw: WheelSample): void {
      for (const sample of gesture.read(raw)) {
        const d = gesture.axis === 'x' ? sample.dx : sample.dy;
        if (!d || !push(sample, d)) continue;
        if (intro.target === 1) {
          tail = { t: sample.t, peak: Math.max(Math.abs(raw.dx), Math.abs(raw.dy)) };
          gesture.drop();
        }
        strip.wake();
        break;
      }
    },
  };
}
