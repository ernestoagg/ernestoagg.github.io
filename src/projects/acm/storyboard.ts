/** What happens in the ACM scene and when, on the scene's clock, and where things are in the screenshots. */
import type { Rect, StackedScreen } from '../../components/screen-stack/screenshots';
import type { CaptionTiming } from '../../scripts/scene/scroll-scene';

export interface PhoneScreen extends StackedScreen {
  /** where the part that stays fixed at the bottom (bar or notice) begins */
  footerY?: number;
  /** the capture, 50 points further down than it is seen whole */
  raised?: boolean;
}

/** the import page: the tap on "add", then reading the links and done */
export const ADD_TAP_AT = 1.25;
export const READING = [1.45, 1.47] as const;
export const READ = [1.81, 1.83] as const;
/** each page fades in over the one before, after the tap that brings it */
export const PAGE_FADES = [
  [2.16, 2.26],
  [3.08, 3.18],
  [5.38, 5.48],
] as const;
/** the properties arrive one by one: the first fades in during `first`, all start within `spread` */
export const ROWS = { first: [2.3, 2.4], spread: 0.55, all: [2.3, 2.95] } as const;
/** the comparison scrolls down to the traffic light */
export const SCROLL_DOWN = [3.28, 3.82] as const;
/** how far, in web and phone points */
export const SCROLL_PX = { web: 384, phone: 1241 };
/** a gentle zoom on the figure, undone before sending it */
export const FIGURE_ZOOM = { in: [5.5, 5.8], out: [5.96, 6.12], web: 1.2, phone: 1.07 } as const;

/** the traffic light leaves the screen and returns */
export const LIGHT_OUT = [3.92, 4.25] as const;
export const LIGHT_BACK = [5.02, 5.22] as const;
export const LIGHT_SPAN = [3.92, 5.22] as const;
/** landscape: the three zones are veiled, then lit in order */
export const VEILS = { on: [4.12, 4.26], off: [4.36, 4.46], step: 0.17 } as const;
/** portrait: the zones one at a time */
export const ZONE_CHANGES = [
  [4.42, 4.52],
  [4.72, 4.82],
] as const;
/** where the light is on each scrolled screen */
export const WEB_LIGHT: Rect = [315, 588, 1200, 256];
export const PHONE_LIGHT: Rect = [16, 536, 369, 339];

/** what else leaves the screen to be read: when it comes in, is being written and goes, and where it was */
export const OBSERVATION = {
  web: { in: [8.72, 8.9], out: [9.38, 9.52], writing: [8.94, 9.3], box: [441, 475.8, 830, 226] },
  phone: { in: [8.86, 9.02], out: [9.38, 9.52], writing: [9.04, 9.34], box: [33, 127.8, 336, 409.3] },
} as const;
export const WARNING = { in: [11.42, 11.6], out: [11.84, 11.98], box: [316, 133, 1080, 95.5] } as const;
/** when the screenshots of the observation are needed */
export const OBSERVATION_AT = 8.7;

/** the device makes room for the final text; in portrait it leaves */
export const ASIDE = [16.4, 16.8] as const;
export const PHONE_EXIT = [16.4, 16.6] as const;
export const FINAL = [16.5, 16.85] as const;
export const CAPTIONS: readonly CaptionTiming[] = [
  [0.95, 1.1, 1.5, 1.64],
  [1.72, 1.86, 2.86, 3.0],
  [3.14, 3.28, 3.82, 3.94],
  [4.1, 4.24, 4.96, 5.1],
  [5.42, 5.56, 5.98, 6.1],
  [6.2, 6.34, 6.9, 7.02],
  [7.2, 7.36, 10.66, 10.8],
  [11.0, 11.16, 14.2, 14.34],
  [14.65, 14.8, 16.25, 16.4],
];

/* The rows of the property table, as they appear one by one. */
export const WEB_ROWS: readonly Rect[] = Array.from({ length: 8 }, (_, i) => [315, 307 + 76 * i, 1082, 76]);
export const PHONE_ROWS: readonly Rect[] = [
  [16, 334, 370, 148],
  [16, 482, 370, 131],
  [16, 613, 370, 131],
  [16, 744, 370, 130],
];

/*
 * The review after the conclusion: each screen comes in with a tap on the control that really brings it.
 */
/** width of the web sidebar entries */
const NAV = 222;
const WEB_WINDOW: Rect = [270, 61, 1170, 775];
export const WEB_SCREENS: readonly StackedScreen[] = [
  { shot: 'a-dialog', at: 6.28, taps: [[6.6, 781, 474.6, 137, 40]] },
  { shot: 'a-list', at: 6.74 },
  { shot: 'b-queue', at: 7.12, mode: 'cut', taps: [[7.42, 1255.2, 287.8, 124.6, 40]] },
  { shot: 'b-property', at: 7.56, taps: [[7.82, 25, 335.3, NAV, 40]] },
  { shot: 'b-conclusion', at: 7.96 },
  {
    shot: 'b-panel',
    at: 8.14,
    mode: 'y',
    shift: 455,
    duration: 0.18,
    box: WEB_WINDOW,
    taps: [[8.42, 1104.6, 220.4, 166.4, 40]],
  },
  { shot: 'b-empty', at: 8.56 },
  { shot: 'b-written', at: 9.36 },
  { shot: 'b-decision', at: 9.6, mode: 'y', shift: 86, box: WEB_WINDOW },
  { shot: 'b-reason', at: 9.76, taps: [[10, 1029.9, 848.5, 172.6, 40]] },
  { shot: 'b-dialog', at: 10.14, taps: [[10.42, 778.7, 480.5, 159.3, 40]] },
  { shot: 'b-sent', at: 10.56 },
  { shot: 'c-list', at: 10.9, mode: 'cut', taps: [[11.2, 25, 249.3, NAV, 40]] },
  { shot: 'c-warnings', at: 11.34, taps: [[12.06, 1253.6, 160.9, 122.2, 40]] },
  { shot: 'c-property', at: 12.2, taps: [[12.44, 25, 251.3, NAV, 40]] },
  { shot: 'c-properties', at: 12.58 },
  {
    shot: 'c-uriarte',
    at: 12.72,
    mode: 'y',
    shift: 72,
    box: [270, 0, 1170, 900],
    taps: [[12.9, 1287.8, 791.1, 40, 24]],
  },
  { shot: 'c-excluded', at: 13.04, taps: [[13.28, 25, 335.3, NAV, 40]] },
  { shot: 'c-conclusion', at: 13.42, taps: [[13.7, 1157.1, 848.5, 138.9, 40]] },
  { shot: 'c-dialog', at: 13.84, taps: [[14.04, 781, 474.6, 137, 40]] },
  { shot: 'c-sent', at: 14.18 },
  { shot: 'd-queue', at: 14.55, mode: 'cut', taps: [[14.82, 1255.2, 287.8, 124.6, 40]] },
  { shot: 'd-property', at: 14.96, taps: [[15.16, 25, 335.3, NAV, 40]] },
  { shot: 'd-conclusion', at: 15.3, taps: [[15.56, 1210.5, 848.5, 85.5, 40]] },
  { shot: 'd-dialog', at: 15.7, taps: [[15.94, 765, 480.5, 173, 40]] },
  { shot: 'd-approved', at: 16.08 },
];

const TABS: Rect = [0, 62, 402, 48];
const belowHeader = (to: number): Rect => [0, 118, 402, to - 118];
export const PHONE_SCREENS: readonly PhoneScreen[] = [
  { shot: 'a-dialog', at: 6.28, footerY: 805, taps: [[6.6, 223, 469.9, 137, 44]] },
  { shot: 'a-list', at: 6.74, footerY: 776 },
  { shot: 'b-queue', at: 7.12, mode: 'cut', taps: [[7.42, 33, 520.5, 336, 44]] },
  { shot: 'b-property', at: 7.56, footerY: 786 },
  { shot: 'b-property-tabs1', at: 7.7, mode: 'x', shift: 247, duration: 0.09, box: TABS, footerY: 786 },
  {
    shot: 'b-property-tabs',
    at: 7.79,
    mode: 'x',
    shift: 247,
    duration: 0.09,
    box: TABS,
    footerY: 786,
    taps: [[8, 277.8, 62, 114.3, 44]],
  },
  { shot: 'b-conclusion', at: 8.14, footerY: 761 },
  {
    shot: 'b-conclusion-middle',
    at: 8.24,
    mode: 'y',
    shift: 511,
    duration: 0.08,
    box: belowHeader(711),
    footerY: 761,
  },
  {
    shot: 'b-panel',
    at: 8.32,
    mode: 'y',
    shift: 511,
    duration: 0.08,
    box: belowHeader(711),
    footerY: 761,
    taps: [[8.46, 33, 218, 166.4, 44]],
  },
  { shot: 'b-empty-top', at: 8.6, footerY: 761 },
  {
    shot: 'b-empty-middle',
    at: 8.7,
    mode: 'y',
    shift: 234,
    duration: 0.07,
    box: belowHeader(711),
    footerY: 761,
  },
  { shot: 'b-empty', at: 8.78, mode: 'y', shift: 233, duration: 0.07, box: belowHeader(711), footerY: 761 },
  { shot: 'b-written', at: 9.36, footerY: 761 },
  { shot: 'b-reason', at: 9.76, footerY: 761, taps: [[10, 116.4, 771.8, 172.6, 44]] },
  { shot: 'b-dialog', at: 10.14, footerY: 761, taps: [[10.42, 190.7, 503.3, 159.3, 44]] },
  { shot: 'b-sent', at: 10.56, footerY: 776 },
  { shot: 'c-list', at: 10.9, mode: 'cut', taps: [[11.2, 128.3, 62, 112.8, 44]] },
  { shot: 'c-warnings', at: 11.34, taps: [[12.06, 61, 392.9, 304, 44]] },
  { shot: 'c-property', at: 12.2 },
  { shot: 'c-property-tabs1', at: 12.3, mode: 'x', shift: 167, duration: 0.07, box: TABS },
  {
    shot: 'c-property-tabs',
    at: 12.37,
    mode: 'x',
    shift: 167,
    duration: 0.07,
    box: TABS,
    taps: [[12.5, 126.1, 62, 150, 44]],
  },
  { shot: 'c-properties', at: 12.64 },
  { shot: 'c-properties-middle', at: 12.74, mode: 'y', shift: 352, duration: 0.07, box: belowHeader(824) },
  {
    shot: 'c-uriarte',
    at: 12.81,
    mode: 'y',
    shift: 352,
    duration: 0.07,
    box: belowHeader(824),
    taps: [[12.95, 281, 777.3, 40, 24]],
  },
  { shot: 'c-excluded', at: 13.09, footerY: 786 },
  {
    shot: 'c-excluded2',
    at: 13.2,
    mode: 'y',
    shift: 100,
    duration: 0.07,
    box: belowHeader(736),
    raised: true,
  },
  { shot: 'c-excluded2-tabs1', at: 13.27, mode: 'x', shift: 81, duration: 0.06, box: TABS, raised: true },
  {
    shot: 'c-excluded2-tabs',
    at: 13.33,
    mode: 'x',
    shift: 80,
    duration: 0.06,
    box: TABS,
    raised: true,
    taps: [[13.42, 277.6, 62, 114.3, 44]],
  },
  { shot: 'c-conclusion', at: 13.56, footerY: 761, taps: [[13.76, 16, 772, 370, 44]] },
  { shot: 'c-dialog', at: 13.9, footerY: 761, taps: [[14.06, 223, 469.9, 137, 44]] },
  { shot: 'c-sent', at: 14.18, footerY: 776 },
  { shot: 'd-queue', at: 14.55, mode: 'cut', taps: [[14.82, 33, 520.5, 336, 44]] },
  { shot: 'd-property', at: 14.96, footerY: 786 },
  { shot: 'd-property-tabs1', at: 15.07, mode: 'x', shift: 247, duration: 0.07, box: TABS, footerY: 786 },
  {
    shot: 'd-property-tabs',
    at: 15.15,
    mode: 'x',
    shift: 247,
    duration: 0.07,
    box: TABS,
    footerY: 786,
    taps: [[15.24, 277.8, 62, 114.3, 44]],
  },
  { shot: 'd-conclusion', at: 15.38, footerY: 761, taps: [[15.56, 297, 772, 89, 44]] },
  { shot: 'd-dialog', at: 15.7, footerY: 761, taps: [[15.94, 177, 491.5, 173, 44]] },
  { shot: 'd-approved', at: 16.08, footerY: 776 },
];
