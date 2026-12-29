/** What happens in the Nuxxo scene and when. */
import type { CaptionTiming } from '../../scripts/scene/scroll-scene';

/** the measurements of the captures in one language (assets/nuxxo/measurements.json) */
type Measurements = (typeof import('../../assets/nuxxo/measurements.json'))['es'];

/** x, y, width and height, in screen points */
export type Rect = readonly [x: number, y: number, width: number, height: number];

export type Transition = 'instant' | 'push' | 'slide-up' | 'slide-down' | 'sheet' | 'sheet-close' | 'cut';

/** screens that are more than one capture */
export type ScreenKind = 'still' | 'explore' | 'long' | 'signature' | 'stripe' | 'analytics';

/** a long screen scrolls down to a measured stop; times count from when the screen enters */
export interface Scroll {
  from: number;
  to: number;
  stop: keyof Measurements['scroll'];
  /** the stop it was already at */
  since?: keyof Measurements['scroll'];
}

interface ScreenSpec {
  id: string;
  /** the capture (f-<image>.webp); the id unless said otherwise */
  image?: string;
  kind?: ScreenKind;
  transition?: Transition;
  duration?: number;
  /** how long until the next screen enters, in story units */
  hold: number;
  /** what the finger taps, just before the next screen: a measured control or a rectangle */
  tap?: keyof Measurements['taps'] | Rect;
  radius?: number;
  /** black around the status bar, instead of the usual dark grey */
  black?: true;
  /** long screens: a title that appears on scrolling, and where the fixed bottom bar sits */
  title?: true;
  bottomBarTop?: number;
  scrolls?: readonly Scroll[];
}

/*
 * The app's story, in order: a summary of the flow, not every step of the app. Times add up by themselves, so a
 * new capture only needs its line.
 */
const SPECS = [
  /* booking */
  { id: 'explore', kind: 'explore', hold: 2.08, tap: [26, 601, 159, 40.3] },
  /* the car page scrolls all the way down to the dates in one go */
  {
    id: 'car',
    kind: 'long',
    image: 'x01',
    transition: 'push',
    hold: 1.45,
    scrolls: [{ from: 0.3, to: 1.15, stop: 'car' }],
    title: true,
    bottomBarTop: 756,
    tap: 'r01',
    radius: 22,
  },
  { id: 'r02', transition: 'slide-up', hold: 0.36, tap: 'r02', radius: 21 },
  { id: 'r03', hold: 0.3, tap: 'r03', radius: 21 },
  { id: 'r04', hold: 0.38, tap: 'r04' },
  /* back on the car page, with the dates and the pickup point; its "Continue" is the usual one */
  { id: 'r05', transition: 'slide-down', hold: 0.55, tap: 'r08' },
  {
    id: 'r09',
    kind: 'long',
    transition: 'push',
    hold: 1.25,
    scrolls: [
      { from: 0.22, to: 0.56, stop: 'summary' },
      { from: 0.9, to: 1.12, stop: 'agreements', since: 'summary' },
    ],
    bottomBarTop: 764,
  },
  /* the two agreements, one at a time; saving the card stays unchecked (r10u and r10a are composites) */
  { id: 'r10b', hold: 0.26, tap: 'r10c', radius: 16 },
  { id: 'r10u', hold: 0.26, tap: 'r10c-2', radius: 16 },
  { id: 'r10a', hold: 0.3, tap: 'r10' },
  { id: 'r11', kind: 'signature', transition: 'sheet', hold: 0.74 },
  { id: 'r12', hold: 0.28, tap: 'r12' },
  /* the signature closes and the payment sheet comes up */
  { id: 'r10a-back', image: 'r10a', transition: 'sheet-close', hold: 0.18 },
  { id: 'stripe', image: 'r10a', kind: 'stripe', transition: 'sheet', hold: 1.32 },
  { id: 'r15', duration: 0.1, hold: 1.18, tap: 'r15' },
  /* extending */
  { id: 'e03', transition: 'slide-down', hold: 0.42, tap: 'e03' },
  { id: 'e04', transition: 'sheet', hold: 0.36, tap: 'e04' },
  { id: 'e05', transition: 'slide-up', hold: 0.36, tap: 'e05', radius: 21 },
  { id: 'e06', hold: 0.4, tap: 'e06' },
  { id: 'e03-back', image: 'e03', transition: 'slide-down', hold: 0.18 },
  { id: 'e07', transition: 'sheet', hold: 0.75, tap: 'e07' },
  { id: 'e08', transition: 'sheet-close', hold: 0.34 },
  /* payments: the details (e08 without the notice) scroll down to "Payments" */
  { id: 'e09', kind: 'long', hold: 0.65, scrolls: [{ from: 0.1, to: 0.44, stop: 'payments' }], tap: 'e09' },
  { id: 'e10', transition: 'push', hold: 0.7 },
  /* the administrator */
  { id: 'a01', transition: 'cut', hold: 0.42, tap: 'a01' },
  { id: 'a02', transition: 'sheet', hold: 0.34, tap: 'a02' },
  { id: 'a03', transition: 'push', hold: 0.36, tap: 'a03' },
  { id: 'a04', hold: 0.34, tap: 'a04' },
  { id: 'a06', hold: 0.28 },
  { id: 'a06b', hold: 0.34 },
  { id: 'a07', transition: 'cut', hold: 0.45, black: true, tap: 'a07', radius: 0 },
  { id: 'analytics', kind: 'analytics', transition: 'push', hold: 1.15, black: true },
] as const satisfies readonly ScreenSpec[];

export type ScreenId = (typeof SPECS)[number]['id'];

/** A screen with its defaults filled in and its times worked out. */
export interface Screen extends ScreenSpec {
  id: ScreenId;
  image: string;
  kind: ScreenKind;
  transition: Transition;
  at: number;
  duration: number;
  tapAt: number;
}

const DURATIONS: Record<Transition, number> = {
  instant: 0.02,
  push: 0.18,
  'slide-up': 0.18,
  'slide-down': 0.18,
  sheet: 0.16,
  'sheet-close': 0.16,
  cut: 0,
};
/** how long before the next screen the finger taps */
const TAP_LEAD = 0.16;

const round = (value: number): number => Number(value.toFixed(3));

function schedule(specs: readonly (ScreenSpec & { id: ScreenId })[]) {
  let sum = 0;
  const starts = specs.map((spec) => {
    const at = round(sum);
    sum += spec.hold;
    return at;
  });
  const screens = specs.map((spec, i): Screen => {
    const at = starts[i] ?? 0;
    const next = starts[i + 1];
    const transition = spec.transition ?? 'instant';
    return {
      ...spec,
      image: spec.image ?? spec.id,
      kind: spec.kind ?? 'still',
      transition,
      at,
      duration: spec.duration ?? DURATIONS[transition],
      tapAt: round(at + (next === undefined ? 0 : next - at - TAP_LEAD)),
    };
  });
  return { screens, end: round(sum) };
}

export const { screens: SCREENS, end: STORY_END } = schedule(SPECS);

export function startOf(id: ScreenId): number {
  const screen = SCREENS.find((s) => s.id === id);
  if (!screen) throw new Error(`Unknown screen: ${id}`);
  return screen.at;
}

/*
 * Two units of time. The app's story (the screens above) counts in story units; the scene moves in screens of
 * scroll. Up to INTRO_END both are the same, so the entrance keeps its own pace; from there on, one story unit
 * takes SCREENS_PER_UNIT screens of scroll.
 */
const INTRO_END = 1.4;
const SCREENS_PER_UNIT = 0.55;

export const storyToScroll = (u: number): number =>
  u < INTRO_END ? u : INTRO_END + (u - INTRO_END) * SCREENS_PER_UNIT;

export const scrollToStory = (s: number): number =>
  s < INTRO_END ? s : INTRO_END + (s - INTRO_END) / SCREENS_PER_UNIT;

/*
 * The website comes after the app. Its times are screens of scroll on their own clock, which starts at
 * WEB_START, so that lengthening the app's story moves them along.
 */
export const WEB_START = storyToScroll(STORY_END) - 4.05;
/** length of the whole scene, in screens of scroll */
export const SCENE_LENGTH = WEB_START + 6;

/** the photo and the devices: `*Scroll` in screens of scroll, the rest on the web clock */
export const STAGING = {
  photoAwayScroll: [0.2, 0.95],
  photoShiftScroll: [0.55, 1.35],
  photoShiftWeb: [5.4, 5.9],
  phoneInScroll: [0.45, 1.2],
  /* portrait: the laptop pushes the phone aside and later the phone comes back */
  narrowSwap: [4.08, 4.5],
  narrowReturn: [5.4, 5.82],
  /* landscape */
  laptopIn: [4.05, 4.5],
  laptopOut: [5.42, 5.75],
  phoneReturn: [5.45, 5.85],
} as const;

/** the list scrolls down and back, the same car opens and its page scrolls a bit (web clock) */
export const WEB = {
  listDown: [4.5, 4.72],
  listUp: [4.76, 4.94],
  tap: 4.91,
  open: [5.04, 5.12],
  detailDown: [5.16, 5.4],
  /** points each page scrolls */
  scroll: 420,
} as const;

/** the black overlay of a cut between two people, in story units around it */
export const CUT = { start: 0.16, dark: 0.02, light: 0.02, end: 0.16 } as const;

/** the signature is drawn: story units from when its sheet enters */
export const SIGNATURE = { name: [0.3, 0.62], underline: [0.64, 0.76] } as const;

/** the card is typed, paid and confirmed: story units from when the payment sheet starts coming up */
export const PAYMENT = {
  typing: { number: [0.2, 0.42], expiry: [0.46, 0.56], cvc: [0.58, 0.66], zip: [0.68, 0.78] },
  tap: 0.84,
  processing: 0.98,
  done: 1.16,
} as const;

/** the header folds, the body moves up and the bars grow: story units from when analytics enters */
export const ANALYTICS = { collapse: [0.35, 0.65], grow: [0.6, 1.0] } as const;

export interface SceneCaption {
  timing: CaptionTiming;
  /** centred under the devices instead of beside them */
  below?: true;
}

/** a caption from when its screen appears until the next one's arrives (story units) */
function during(from: ScreenId | number, to: ScreenId, extra = 0): SceneCaption {
  const a = typeof from === 'number' ? from : startOf(from) + 0.06;
  const b = startOf(to) + extra;
  return {
    timing: [storyToScroll(a), storyToScroll(a + 0.18), storyToScroll(b - 0.14), storyToScroll(b + 0.02)],
  };
}

/** one per caption text, in order */
export const CAPTIONS: readonly SceneCaption[] = [
  during(0.95, 'car'),
  during('car', 'r02'),
  during('r02', 'r09'),
  during('r09', 'stripe'),
  during('stripe', 'r15'),
  during('r15', 'e03'),
  during('e03', 'e09'),
  during('e09', 'a01', -0.1),
  during('a01', 'a07'),
  during('a07', 'analytics', 1.2),
  /* the website's, with the laptop in the middle */
  { timing: [4.42 + WEB_START, 4.58 + WEB_START, 5.3 + WEB_START, 5.46 + WEB_START], below: true },
];

/** when the final text appears; in portrait, once the laptop has gone */
export const FINAL = { wide: [5.65, 5.95], narrow: [5.8, 6] } as const;
