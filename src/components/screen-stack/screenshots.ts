/** How the screenshots of a mock-up are declared, loaded, placed and cropped. All sizes in screen points. */
import type { ImageMetadata } from 'astro';

export type Rect = readonly [x: number, y: number, width: number, height: number];
/** when, on the scene's clock, and where */
export type Tap = readonly [at: number, ...Rect];

export interface ScreenSize {
  width: number;
  height: number;
}

/** one screen of a stack (scripts/scene/screen-stack.ts) */
export interface StackedScreen {
  /** name of its screenshot */
  shot: string;
  at: number;
  /** fades over the one before, changes under a black cut, or slides part of itself */
  mode?: 'cut' | 'x' | 'y';
  duration?: number;
  /** when sliding: how many points, and the area that moves */
  shift?: number;
  box?: Rect;
  taps?: readonly Tap[];
}

export const lazyImage = ({ src, width, height }: ImageMetadata) => ({
  src,
  width,
  height,
  loading: 'lazy' as const,
  decoding: 'async' as const,
  alt: '',
});

/** Not requested until the scene asks for it. */
export const deferredImage = ({ src, width, height }: ImageMetadata) => ({
  'data-src': src,
  width,
  height,
  alt: '',
});

export const placeAt = (x: number, y: number, width: number, height: number): string =>
  `left:${x}px;top:${y}px;width:${width}px;height:${height}px`;

/** Shows only that area of a full screenshot. */
export const cropTo = ([x, y, width, height]: Rect, screen: ScreenSize): string => {
  const bottom = Math.max(0, screen.height - y - height);
  return `clip-path:inset(${y}px ${screen.width - x - width}px ${bottom}px ${x}px)`;
};

/**
 * A screenshot inside a sliding window: cropped to the area that moves, so that it does not drag the header or
 * the bottom bar along. `raise`: the capture is seen that many points further down.
 */
export const inWindow = ([x, y, width, height]: Rect, screen: ScreenSize, raise = 0): string =>
  `left:${-x}px;top:${-y - raise}px;` +
  `clip-path:inset(${y + raise}px ${screen.width - x - width}px ` +
  `${screen.height - y - raise - height}px ${x}px)`;

/** The fixed bar at the bottom of a page, from `y` down. */
export const bottomFrom = (y: number): string => `clip-path: inset(${y}px 0 0 0)`;
