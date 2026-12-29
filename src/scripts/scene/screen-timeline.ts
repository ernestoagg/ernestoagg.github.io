/** The timeline of a device that shows a sequence of screenshots, held back until they are decoded. */
import { smoothstep } from '../lib/math';
import type { ImageLoader } from './image-loader';

/** some screenshots, visible between `from` and `to`, on the scene's clock */
export interface Span {
  from: number;
  to: number;
  imgs: HTMLImageElement[];
}

/** a stretch of the clock during which something moves */
export type Motion = readonly [from: number, to: number];

/** how many screens are decoded ahead, in the direction of the scroll, and how many behind */
const AHEAD = 6;
const BEHIND = 2;

/** Spans of a stack of screens: each one is visible from when it enters until the next one has entered. */
export const stackSpans = (
  layers: ReadonlyArray<{ at: number; duration: number; imgs: HTMLImageElement[] }>,
): Span[] =>
  layers.map((layer, i) => {
    const next = layers[i + 1];
    return { from: layer.at, to: next ? next.at + next.duration : Infinity, imgs: layer.imgs };
  });

/** offsets around a cut: fade to black from `start` to `dark` before it, back from `light` to `end` after */
export interface CutShape {
  start: number;
  dark: number;
  light: number;
  end: number;
}

/** 0..1: opacity of the black overlay that hides a hard cut between two screens. */
export const cutOpacity = (u: number, cuts: readonly number[], shape: CutShape): number =>
  Math.max(
    0,
    ...cuts.map(
      (c) =>
        smoothstep(u, c - shape.start, c - shape.dark) * (1 - smoothstep(u, c + shape.light, c + shape.end)),
    ),
  );

/**
 * Returns a function giving the moment that can be shown: `u`, or the last one shown if its screenshots are not
 * there yet; `null` while there has been none. `motions` are the stretches where something changes: while
 * waiting, the screen is not left halfway through one.
 */
export function createScreenTimeline(
  loader: ImageLoader,
  spans: Span[],
  motions: Motion[],
): (u: number) => number | null {
  const ordered = [...spans].sort((a, b) => a.from - b.from);
  let shown: number | null = null;
  let previous = 0;
  let forward = true;
  let window = '';

  const isReady = (u: number): boolean =>
    ordered.every((s) => u < s.from || u >= s.to || s.imgs.every((i) => loader.isDecoded(i)));

  /** Decodes what is visible and, ahead of time, what is coming. */
  function preload(u: number): void {
    let i = 0;
    while (i + 1 < ordered.length && ordered[i + 1]!.from <= u) i++;
    const first = Math.max(0, i - (forward ? BEHIND : AHEAD));
    const last = Math.min(ordered.length, i + 1 + (forward ? AHEAD : BEHIND));
    const next = `${first} ${last} ${loader.failures}`;
    // what is visible, first
    for (const span of ordered) if (u >= span.from && u < span.to) loader.ready(span.imgs);
    // what comes next is not requested until what is visible has arrived: it would take its bandwidth
    if (next === window || !isReady(u)) return;
    window = next;
    for (const span of ordered.slice(first, last))
      for (const img of span.imgs) {
        // what was already there is decoded again: it may have been dropped from memory
        if (!loader.isDecoded(img)) loader.request(img, false);
        else void img.decode().catch(() => {});
      }
  }

  return (u) => {
    if (u !== previous) forward = u > previous;
    previous = u;
    preload(u);
    if (isReady(u)) {
      shown = u;
      return u;
    }
    // if nothing has been shown yet, the beginning will do as soon as it is there
    if (shown === null) {
      if (!isReady(0)) return null;
      shown = 0;
    }
    const last = shown;
    const motion = motions.find(([a, b]) => last > a && last < b);
    if (motion) shown = [motion[1], motion[0]].find(isReady) ?? last;
    return shown;
  };
}
