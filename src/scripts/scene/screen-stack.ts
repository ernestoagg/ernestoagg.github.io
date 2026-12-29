/**
 * A stack of screenshots on a device: each screen covers the one before, fading, sliding part of itself or
 * changing behind a black cut, and flashes the taps that lead on. Markup: components/screen-stack/.
 */
import { query, queryAll, setLayer } from '../lib/dom';
import { pulse, SLOW_PULSE, smoothstep } from '../lib/math';
import { cutOpacity, stackSpans, type CutShape, type Motion, type Span } from './screen-timeline';

/** how long before its turn, on the scene's clock, a screenshot is requested */
export const REQUEST_AHEAD = 3.5;
const CUT: CutShape = { start: 0.14, dark: 0.02, light: 0.04, end: 0.18 };
/** between two states the change is almost instant: a fade would show two texts at once */
const QUICK_FADE = 0.02;

export interface Screen {
  element: HTMLElement;
  at: number;
  mode: 'cut' | 'x' | 'y' | undefined;
  duration: number;
  /** points travelled by what slides */
  shift: number;
  images: HTMLImageElement[];
  /** its screenshots not requested yet */
  pending: HTMLImageElement[];
  /** what covers it whole, and the window where the previous screenshot and this one slide */
  fixed: HTMLElement[];
  window: HTMLElement | null;
  sliding: HTMLElement[];
}

export interface ScreenStack {
  screens: Screen[];
  cuts: number[];
  overlay: HTMLElement;
  taps: { element: HTMLElement; at: number }[];
}

export const deferredImages = (root: ParentNode): HTMLImageElement[] =>
  queryAll<HTMLImageElement>('img[data-src]', root);

const readScreen = (element: HTMLElement): Screen => ({
  element,
  at: Number(element.dataset['at']),
  mode: element.dataset['mode'] as Screen['mode'],
  duration: Number(element.dataset['duration'] ?? QUICK_FADE),
  shift: Number(element.dataset['shift'] ?? 0),
  images: queryAll<HTMLImageElement>('img', element),
  pending: deferredImages(element),
  fixed: queryAll(':scope > img', element),
  window: element.querySelector<HTMLElement>('.stack-window'),
  sliding: queryAll('.stack-window img', element),
});

export function readScreenStack(device: HTMLElement): ScreenStack {
  const screens = queryAll('.stack-screen', device).map(readScreen);
  return {
    screens,
    cuts: screens.filter((screen) => screen.mode === 'cut').map((screen) => screen.at),
    overlay: query('.screen-cut', device),
    taps: queryAll('[data-tap-at]', device).map((element) => ({
      element,
      at: Number(element.dataset['tapAt']),
    })),
  };
}

export const screenSpans = ({ screens }: ScreenStack): Span[] =>
  stackSpans(screens.map(({ at, duration, images }) => ({ at, duration, imgs: images })));

export const screenMotions = ({ screens, cuts }: ScreenStack): Motion[] => [
  ...screens.map(({ at, duration }): Motion => [at, at + duration]),
  ...cuts.map((at): Motion => [at - CUT.start, at + CUT.end]),
];

export function requestImages(pending: HTMLImageElement[]): void {
  for (const img of pending.splice(0)) {
    const src = img.dataset['src'];
    if (src && !img.getAttribute('src')) img.src = src;
  }
}

/** By the scroll position, not by what is already on show, which may be waiting for an image. */
export function requestUpcoming({ screens }: ScreenStack, u: number): void {
  for (const screen of screens) {
    if (screen.pending.length && u > screen.at - REQUEST_AHEAD) requestImages(screen.pending);
  }
}

/** 0..1: how far a screen has come in; the one at the very start is already there. */
function arrival({ at, mode, duration }: Screen, u: number): number {
  if (at === 0) return 1;
  if (mode === 'cut') return u >= at ? 1 : 0;
  return smoothstep(u, at, at + duration);
}

function paintWindow(screen: Screen, entered: number, sliding: boolean): void {
  if (!screen.window) return;
  // what does not slide changes halfway
  for (const image of screen.fixed) image.style.opacity = sliding ? String(Math.round(entered)) : '';
  screen.window.style.visibility = sliding ? '' : 'hidden';
  screen.sliding.forEach((image, i) => {
    const px = (i - entered) * screen.shift;
    image.style.transform = screen.mode === 'x' ? `translateX(${px}px)` : `translateY(${px}px)`;
  });
}

export function paintScreenStack(stack: ScreenStack, u: number, still: boolean): void {
  const arrivals = stack.screens.map((screen) => arrival(screen, u));
  stack.screens.forEach((screen, i) => {
    const entered = arrivals[i] ?? 0;
    const slides = screen.mode === 'x' || screen.mode === 'y';
    // with reduced motion what would slide changes at once, halfway
    const sliding = slides && !still;
    const covered = arrivals[i + 1] === 1 || entered === 0;
    const opacity = sliding ? 1 : slides ? Math.round(entered) : entered;
    setLayer(screen.element, covered ? 0 : opacity);
    paintWindow(screen, entered, sliding);
  });
  stack.overlay.style.opacity = cutOpacity(u, stack.cuts, CUT).toFixed(3);
  for (const { element, at } of stack.taps) element.style.opacity = pulse(u, at, SLOW_PULSE).toFixed(3);
}
