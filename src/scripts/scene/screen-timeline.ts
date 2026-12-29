/** The timeline of a device that shows a sequence of screenshots, held back until they are decoded. */
import { clamp, smoothstep } from '../lib/math';
import { Spring } from '../motion/spring';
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
/** stiffness of the catch-up after a wait: it gets there in 0.3 to 0.6 s, according to the distance */
const CATCH_UP_W = 13;
/** fastest it catches up, in units of the clock per second: after a very long wait it takes longer */
const CATCH_UP_SPEED = 24;
/** left this close by a wait, it goes straight there: it is no more than a step of the scroll */
const NEAR = 0.15;
/** closer than this, the catch-up is over */
const THERE = 0.01;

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
 * Smoothly closes the gap that a wait has opened between what is shown and the scroll. It never goes past the
 * scroll and turns back with it. `step` returns where it is now; `hold` puts it back at rest.
 */
function createCatchUp() {
  const spring = new Spring();
  spring.w = CATCH_UP_W;
  let time = 0;

  return {
    hold(at: number): void {
      spring.x = at;
      spring.v = 0;
      time = 0;
    },
    step(to: number): number {
      const now = performance.now();
      const dt = time ? Math.min(0.05, (now - time) / 1000) : 0;
      time = now;
      const from = spring.x;
      spring.target = to;
      spring.step(dt);
      // only towards the scroll, never past it
      const reach = Math.min(Math.abs(to - from), CATCH_UP_SPEED * dt);
      spring.x = clamp(spring.x, to < from ? from - reach : from, to > from ? from + reach : from);
      spring.v = clamp(spring.v, -CATCH_UP_SPEED, CATCH_UP_SPEED);
      return spring.x;
    },
  };
}

/**
 * Returns a function giving the moment that can be shown: `u`, or the last one shown if its screenshots are not
 * there yet; `null` while there has been none. After a wait it does not jump to `u`: it catches up (at once with
 * reduced motion). `motions` are the stretches where something changes: while waiting, the screen is not left
 * halfway through one. `extra` are images outside the timeline, downloaded after its own.
 */
export function createScreenTimeline(
  loader: ImageLoader,
  spans: Span[],
  motions: Motion[],
  extra: HTMLImageElement[] = [],
): (u: number) => number | null {
  const ordered = [...spans].sort((a, b) => a.from - b.from);
  let shown: number | null = null;
  let previous = 0;
  let forward = true;
  let requested = '';
  /** every screenshot, from the current window on */
  let later: HTMLImageElement[] = [];
  /** `waited`: what is shown lags behind because of a wait; `catching`: it is on its way */
  let waited = false;
  let catching = false;
  const catchUp = createCatchUp();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  // a scene entered again starts where the scroll is
  ordered[0]?.imgs[0]?.closest('dialog')?.addEventListener('close', () => (waited = catching = false));

  const visibleAt = (u: number): Span[] => ordered.filter((s) => u >= s.from && u < s.to);
  const isReady = (u: number): boolean => visibleAt(u).every((s) => s.imgs.every((i) => loader.isDecoded(i)));

  /** Decodes what is visible and, ahead of time, what is coming. */
  function preload(u: number): void {
    let i = 0;
    while (i + 1 < ordered.length && ordered[i + 1]!.from <= u) i++;
    const first = Math.max(0, i - (forward ? BEHIND : AHEAD));
    const last = Math.min(ordered.length, i + 1 + (forward ? AHEAD : BEHIND));
    const next = `${first} ${last} ${loader.failures}`;
    // what is visible, first
    for (const span of visibleAt(u)) loader.ready(span.imgs);
    // what comes next is not requested until what is visible has arrived: it would take its bandwidth
    if (!isReady(u)) return;
    if (next === requested) return loader.download(later);
    requested = next;
    for (const span of ordered.slice(first, last))
      for (const img of span.imgs) {
        // what was already there is decoded again: it may have been dropped from memory
        if (!loader.isDecoded(img)) loader.request(img, false);
        else void img.decode().catch(() => {});
      }
    later = [...ordered.slice(first), ...ordered.slice(0, first)].flatMap((s) => s.imgs).concat(extra);
    loader.download(later);
  }

  /** The loop of the scene stops with the scroll: more frames are asked for while catching up. */
  function keepPainting(): void {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      loader.repaint();
    });
  }

  /** `u` is ready, but what is shown is still `from`. */
  function approach(from: number, u: number): number {
    const near = Math.abs(u - from) <= (catching ? THERE : NEAR);
    if (!near && !reducedMotion.matches) {
      catching = true;
      const at = catchUp.step(u);
      if (Math.abs(u - at) > THERE) {
        keepPainting();
        // what is on the way may still be decoding
        for (const span of visibleAt(at)) loader.ready(span.imgs);
        return isReady(at) ? at : from;
      }
    }
    waited = catching = false;
    return u;
  }

  return (u) => {
    if (u !== previous) forward = u > previous;
    previous = u;
    preload(u);
    if (isReady(u)) return (shown = waited && shown !== null ? approach(shown, u) : u);
    // if nothing has been shown yet, the beginning will do as soon as it is there
    if (shown === null) {
      if (!isReady(0)) return null;
      shown = 0;
    }
    const last = shown;
    const motion = motions.find(([a, b]) => last > a && last < b);
    if (motion) shown = [motion[1], motion[0]].find(isReady) ?? last;
    waited = true;
    catching = false;
    catchUp.hold(shown);
    return shown;
  };
}
