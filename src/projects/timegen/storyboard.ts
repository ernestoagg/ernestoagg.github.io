/** What happens in the TimeGen scene and when, in screens of scroll. */
import type { CaptionTiming } from '../../scripts/scene/scroll-scene';

/** the working day in minutes since midnight, and the lunch break */
export const DAY = { start: 8 * 60, end: 16 * 60 + 30, break: [12 * 60, 12 * 60 + 30] } as const;

/** the finger taps: when and on what */
export const TAPS = [
  [0.85, '[data-tap="project"]'],
  [1.9, '[data-tap="start"]'],
  [3.2, '[data-tap="end"]'],
  [3.45, '[data-tap="bell"]'],
  [4.66, '[data-app="inure"]'],
  [5.35, '[data-tab="Operations"]'],
] as const;

/** the clock-in sheet: up and down */
export const SHEET = { up: [0.92, 1.14], down: [1.98, 2.18] } as const;
/** the blue dot walks to the site, and the start button lights up */
export const WALK = [1.18, 1.7] as const;
export const START_ENABLED = [1.66, 1.76] as const;
/** clocked in from the tap on "start" to the end of the sheet */
export const CLOCKED_IN = [1.96, 3.26] as const;
export const WORKDAY = [2.28, 3.05] as const;
export const ACTIVITY_IN = [3.51, 3.63] as const;

/** switching apps with the iOS gesture: the finger, the swipe and the new app growing */
export const SWITCH = {
  fingerIn: [4.12, 4.15],
  fingerOut: [4.55, 4.59],
  shrink: [4.15, 4.35],
  slide: [4.36, 4.55],
  grow: [4.74, 4.92],
} as const;

export const OPERATIONS_AT = 5.41;
export const OPERATIONS_IN = [OPERATIONS_AT, 5.53] as const;
/** in portrait, the phone leaves room for the final text */
export const PHONE_OUT = [5.72, 5.92] as const;

export const CAPTIONS: readonly CaptionTiming[] = [
  [0.55, 0.75, 1.78, 1.93],
  [2.16, 2.34, 3.3, 3.43],
  [3.56, 3.72, 4.2, 4.32],
  [4.8, 4.98, 5.62, 5.74],
];
export const FINAL = [5.8, 6.05] as const;
