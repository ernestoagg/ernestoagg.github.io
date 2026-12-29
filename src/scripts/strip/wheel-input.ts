/** Wheel and trackpad: horizontal gestures glide the film; wheel and vertical ones move a frame at a time. */
import type { Intro } from '../intro/intro';
import { FOLLOW_W, HIT_OVERSHOOT, HIT_SPEED, SETTLE_SPEED, WHEEL_W } from '../motion/constants';
import { Glide } from '../motion/glide';
import { rubberBand, undoRubberBand } from '../motion/rubber-band';
import { settleStiffness } from '../motion/spring';
import { WheelGesture, type WheelSample } from '../motion/wheel-gesture';
import { WheelStepper } from '../motion/wheel-stepper';
import { clamp } from '../lib/math';
import type { Openings } from '../scene/openings';
import { createIntroWheel } from './intro-wheel';
import type { Strip } from './strip';
import { readWheelDelta } from './wheel-delta';

/** ms without events that end a horizontal gesture and a stepped one */
const GLIDE_PAUSE_MS = 130;
const STEP_PAUSE_MS = 140;

interface Options {
  view: HTMLElement;
  strip: Strip;
  intro: Intro;
  openings: Openings;
  reducedMotion: MediaQueryList;
}

export function bindWheelInput({ view, strip, intro, openings, reducedMotion }: Options): void {
  const gesture = new WheelGesture();
  const glide = new Glide();
  const stepper = new WheelStepper();
  const introWheel = createIntroWheel({ gesture, intro, strip, reducedMotion });
  /** a horizontal gesture is carrying the film */
  let gliding = false;

  // another input takes over: the rest of the horizontal gesture does not count
  strip.settle.onCancel = () => {
    if (!gliding) return;
    gliding = false;
    gesture.drop();
  };

  /** Leaves the film on a frame, keeping its speed. */
  function settleFilm(): void {
    const { x, v } = strip.motion;
    if (strip.returnFromStretch(v)) return;
    const i = glide.destination(x, v, strip.end);
    strip.goTo(i, v, settleStiffness(i - x, v));
  }

  /** The gesture is already resolved: what is left of its inertia does not count. */
  function swallow(): void {
    strip.settle.cancel();
    gesture.drop();
  }

  function startGlide(t: number): void {
    gliding = true;
    strip.cancelArrival();
    const { x, v, target } = strip.motion;
    // if it was already on its way, the target starts ahead and does not slow it down
    const ahead = x + (2 * v) / FOLLOW_W;
    const from = clamp(ahead, Math.min(x, target), Math.max(x, target));
    glide.start(undoRubberBand(from, strip.end), strip.target(), t);
  }

  /** The hand moves a target and the film follows it. */
  function slide({ dx, t }: WheelSample): void {
    if (!gliding) startGlide(t);
    glide.move(dx / strip.pitch, t, strip.end);
    // backup: the events stop without ever slowing down
    strip.settle.schedule(GLIDE_PAUSE_MS, () => {
      gliding = false;
      settleFilm();
    });
    const { target, direction, speed } = glide;
    const { x, v } = strip.motion;
    const edge = strip.edge(direction);
    const outside = (target - edge) * direction > 0;
    const hit = outside && speed >= HIT_SPEED;
    if (hit && (v * direction >= HIT_SPEED || (x - edge) * direction >= HIT_OVERSHOOT)) {
      swallow();
      strip.bump(edge, v);
    } else if (!hit && glide.isCoasting(t) && (outside || speed < SETTLE_SPEED)) {
      swallow();
      settleFilm();
      // with momentum it goes fully against the end; with the hand, rubber
    } else strip.follow(hit ? target : rubberBand(target, strip.end), FOLLOW_W);
    strip.wake();
  }

  /** One frame per gesture: mouse wheel, vertical trackpad and reduced motion. */
  function roll(delta: number, t: number): void {
    const from = strip.settle.pending ? strip.motion.target : strip.motion.x;
    const target = stepper.move(delta, t, from, strip.pitch, strip.end);
    strip.settle.schedule(STEP_PAUSE_MS, () =>
      strip.goTo(stepper.settle(target, strip.end), undefined, WHEEL_W),
    );
    if (reducedMotion.matches) return;
    const direction = Math.sign(delta);
    if (stepper.isNew && stepper.from === strip.edge(direction)) strip.nudge(direction);
    if (target !== strip.motion.target) strip.follow(target, WHEEL_W);
    strip.wake();
  }

  function onWheel(e: WheelEvent): void {
    if (e.ctrlKey) return; // browser zoom
    // horizontally too: it must not be Back or Forward
    e.preventDefault();
    if (strip.hand !== 'off' || openings.active()) return;
    const { dx, dy, notch } = readWheelDelta(e, strip.viewSize.height);
    const sample = { dx, dy, t: e.timeStamp, notch: notch && !gliding };
    if (introWheel.swallows(sample)) return;
    if (intro.active) return introWheel.feed(sample);
    for (const read of gesture.read(sample)) {
      const horizontal = gesture.axis === 'x';
      if (horizontal && !read.notch && !reducedMotion.matches) slide(read);
      else {
        const delta = horizontal ? read.dx : read.dy;
        if (delta) roll(delta, read.t);
      }
    }
  }

  view.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('blur', () => strip.settle.flush());
}
