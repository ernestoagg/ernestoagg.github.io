/** When things happen on the way up, in screens of scroll. */
import type { CaptionTiming } from '../../scripts/scene/scroll-scene';

/** one per stage */
export const CAPTIONS: readonly CaptionTiming[] = [
  [0.45, 0.7, 1.5, 1.7],
  [1.8, 2.05, 2.85, 3.05],
  [3.15, 3.4, 4.2, 4.4],
  [4.5, 4.75, 5.55, 5.75],
];
export const FINAL = [5.85, 6.25] as const;

/** the climb ends here */
export const CLIMB_END = 6.15;
/** reaching the top, the photo dims so that the email can be read */
export const ARRIVAL = [5.65, 6.2] as const;
/** the walls fall into shadow and the light stays on the doors */
export const SHADE_IN = [0.5, 4.4] as const;
export const GLOW_IN = [0.4, 5.75] as const;

/** where the doors end up at the top, as a share of the screen height */
export const DOORS_AT = { wide: 0.31, narrow: 0.36 };
