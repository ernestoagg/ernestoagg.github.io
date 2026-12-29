/** What happens in the Infraestudio scene and when, on the scene's clock, and where things are in the screenshots. */
import type { Rect, StackedScreen } from '../../components/screen-stack/screenshots';
import type { CaptionTiming } from '../../scripts/scene/scroll-scene';

export interface InfraScreen extends StackedScreen {
  /** the whole page, which goes up `by` points between `from` and `to` */
  scroll?: { from: number; to: number; by: number };
  /** what stays still while the page goes up, with no background */
  fixed?: string;
  /** the rows that change places: the area of each, top to bottom; the rising one swerves `aside` points */
  reorder?: { from: number; to: number; rows: readonly Rect[]; aside?: number };
  /** phone: where the part that stays fixed at the bottom begins */
  footerY?: number;
  /** phone: the notice, which only comes down enough to be seen whole */
  toast?: boolean;
}

/* the zooms on the laptop: [starts, arrived, starts leaving, gone, scale, origin x, origin y] */
export const ZOOMS = [
  /* the grid of the site, before and after reordering */
  [1.15, 1.4, 1.85, 2.03, 1.5, 720, 210],
  [4.35, 4.58, 4.98, 5.15, 1.5, 720, 210],
  /* the order list, while being edited; undone on saving, so that the notice shows whole */
  [2.16, 2.38, 3.68, 3.84, 1.22, 1386, 211],
  /* the layout dropdown */
  [5.98, 6.18, 6.72, 6.9, 1.35, 964, 740],
] as const;

/** the device makes room for the final text; in portrait it leaves */
export const ASIDE = [10.08, 10.45] as const;
export const PHONE_EXIT = [10.2, 10.36] as const;
export const FINAL = [10.3, 10.65] as const;
export const CAPTIONS: readonly CaptionTiming[] = [
  [0.95, 1.1, 1.94, 2.08],
  [2.25, 2.4, 3.96, 4.1],
  [4.32, 4.46, 5.6, 5.72],
  [5.94, 6.08, 6.92, 7.05],
  [7.15, 7.3, 8.02, 8.15],
  [8.25, 8.4, 8.92, 9.04],
  [9.18, 9.32, 9.98, 10.1],
];

/* the fifth row goes up to the first place and the others move down one */
const WEB_ROWS: readonly Rect[] = [0, 1, 2, 3, 4].map((i) => [292, 294.3 + 82 * i, 300, 80]);
/* on the phone, the whole width but the number: so the row going up fully covers those it crosses */
const PHONE_ROWS: readonly Rect[] = [77, 204, 331, 458, 585].map((y) => [40, y + 1, 346, 125]);

export const WEB_SCREENS: readonly InfraScreen[] = [
  { shot: 'web-01', at: 0 },
  { shot: 'web-02', at: 2.15, mode: 'cut', taps: [[2.45, 1360, 639.8, 56, 44]] },
  { shot: 'web-03a', at: 2.65, reorder: { from: 2.85, to: 3.25, rows: WEB_ROWS, aside: 320 } },
  { shot: 'web-03', at: 3.32, taps: [[3.55, 1298.6, 725.3, 117.4, 44]] },
  { shot: 'web-04', at: 3.7 },
  { shot: 'web-05', at: 4.2, mode: 'cut', taps: [[5.25, 292, 170, 198.5, 198.5]] },
  { shot: 'web-06', at: 5.42, duration: 0.08 },
  { shot: 'web-09', at: 5.85, mode: 'cut', taps: [[6.3, 697, 641.6, 387, 37]] },
  { shot: 'web-10', at: 6.45 },
  { shot: 'web-10b', at: 6.98, duration: 0.08, taps: [[7.18, 892.6, 164, 108.8, 44]] },
  { shot: 'web-11', at: 7.34, duration: 0.06, taps: [[7.56, 726.8, 14.8, 56.8, 31.4]] },
  { shot: 'web-11b', at: 7.7, taps: [[7.92, 1312.3, 14.8, 109.7, 31.4]] },
  { shot: 'web-10b', at: 8.08, duration: 0.03, taps: [[8.26, 1156.7, 164, 141.6, 44]] },
  { shot: 'web-13', at: 8.42 },
  {
    shot: 'web-14-long',
    at: 9.1,
    mode: 'cut',
    scroll: { from: 9.5, to: 9.82, by: 301 },
    fixed: 'web-14-fixed',
  },
];

export const PHONE_SCREENS: readonly InfraScreen[] = [
  { shot: 'mobile-01', at: 0 },
  { shot: 'mobile-02b', at: 2.15, mode: 'cut', taps: [[2.45, 207.6, 657, 56, 44]] },
  { shot: 'mobile-03a', at: 2.65, reorder: { from: 2.74, to: 3.08, rows: PHONE_ROWS } },
  /* the page shifts a few points by itself on reordering */
  { shot: 'mobile-03', at: 3.1, mode: 'y', shift: 6, duration: 0.05, box: [0, 61, 402, 813] },
  /* the list stays at the top for a while; then moves just enough for the save button to show whole */
  {
    shot: 'mobile-03b',
    at: 3.48,
    mode: 'y',
    shift: 50,
    duration: 0.08,
    box: [0, 61, 402, 813],
    taps: [[3.62, 16, 734, 117.4, 44]],
  },
  { shot: 'mobile-04', at: 3.8, toast: true },
  { shot: 'mobile-05', at: 4.2, mode: 'cut', taps: [[5.25, 20, 161, 175, 217.8]] },
  { shot: 'mobile-06-long', at: 5.42, duration: 0.08, scroll: { from: 5.52, to: 5.74, by: 410 } },
  { shot: 'mobile-09', at: 5.85, mode: 'cut', footerY: 806, taps: [[6.3, 46, 539.4, 310, 37]] },
  { shot: 'mobile-10', at: 6.45, footerY: 806 },
  { shot: 'mobile-10b', at: 6.98, duration: 0.08, footerY: 806, taps: [[7.18, 16, 260, 108.8, 44]] },
  { shot: 'mobile-11', at: 7.34, duration: 0.06, taps: [[7.92, 274.3, 30.4, 109.7, 31.4]] },
  /* the button is on the fixed bar, which shows 50 points higher */
  { shot: 'mobile-10b', at: 8.08, duration: 0.03, footerY: 806, taps: [[8.26, 205, 768, 181, 44]] },
  { shot: 'mobile-13', at: 8.42, toast: true },
  { shot: 'mobile-14-long', at: 9.1, mode: 'cut', scroll: { from: 9.5, to: 9.82, by: 137 } },
];
