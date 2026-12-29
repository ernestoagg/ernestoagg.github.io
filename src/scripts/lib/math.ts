/** Numeric helpers shared by the strip and the scenes. */

export const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Clamped linear progress of `s` between `from` and `to`, 0..1. */
export const progress = (s: number, from: number, to: number): number =>
  clamp((s - from) / (to - from), 0, 1);

/** Like `progress`, easing in and out. */
export const smoothstep = (s: number, from: number, to: number): number => {
  const t = progress(s, from, to);
  return t * t * (3 - 2 * t);
};

/** Quintic ease of `t` in 0..1: starts and ends with no speed nor acceleration. */
export const smootherstep = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);

/** A flash that rises at `at`: offsets for the end of the rise, the start of the fall and the end. */
export interface PulseShape {
  rise: number;
  hold: number;
  end: number;
}

export const QUICK_PULSE: PulseShape = { rise: 0.04, hold: 0.09, end: 0.14 };
export const SLOW_PULSE: PulseShape = { rise: 0.06, hold: 0.12, end: 0.17 };

/** 0..1: how visible a flash that starts at `at` is at `s` (used for finger taps). */
export const pulse = (s: number, at: number, shape: PulseShape = QUICK_PULSE): number =>
  smoothstep(s, at, at + shape.rise) * (1 - smoothstep(s, at + shape.hold, at + shape.end));
