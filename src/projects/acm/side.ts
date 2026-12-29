/**
 * One of the two devices: the laptop in landscape, the phone in portrait. Both tell the same with the same
 * parts, each on its own timeline, since its screenshots and what leaves its screen differ.
 */
import { smoothstep } from '../../scripts/lib/math';
import type { ImageLoader } from '../../scripts/scene/image-loader';
import {
  paintScreenStack,
  REQUEST_AHEAD,
  requestUpcoming,
  screenMotions,
  screenSpans,
  type ScreenStack,
} from '../../scripts/scene/screen-stack';
import { createScreenTimeline, type Motion, type Span } from '../../scripts/scene/screen-timeline';
import type { Staging } from '../../scripts/scene/two-devices';
import type { createPages } from './pages';
import { LIGHT_BACK, LIGHT_OUT, OBSERVATION_AT, PAGE_FADES, ROWS } from './storyboard';

/** `u` is the scroll position; `v`, what can be shown of it (decoded screenshots) */
export interface Frame extends Omit<Staging, 'ready'> {
  v: number;
  /** how far the traffic light is off the screen */
  out: number;
}

export interface Side {
  measure(vw: number, vh: number, narrow: boolean): void;
  timeline(u: number): number | null;
  place(staging: Staging): void;
  hide(): void;
  /** returns how much of something is out of the screen, 0..1, to dim the rest */
  paint(frame: Frame): number;
}

/** what leaves the screen after the light fades in and out in these lengths */
const POPOUT_MOTION = { enter: 0.18, leave: 0.14 };

interface Parts {
  pages: ReturnType<typeof createPages>;
  stack: ScreenStack;
  light: Span;
  popouts: Span[];
}

/** The timeline of a device: pages, review and what leaves the screen. */
export function createSideTimeline(loader: ImageLoader, { pages, stack, light, popouts }: Parts) {
  const [first] = stack.screens;
  const reviewStart = first ? first.at + first.duration : Infinity;
  const [toProperties, toComparables, toConclusion] = PAGE_FADES;
  const motions: Motion[] = [
    toProperties,
    ROWS.all,
    toComparables,
    toConclusion,
    LIGHT_OUT,
    LIGHT_BACK,
    ...screenMotions(stack),
    ...popouts.flatMap(({ from, to }): Motion[] => [
      [from, from + POPOUT_MOTION.enter],
      [to - POPOUT_MOTION.leave, to],
    ]),
  ];
  const spans = [...pages.spans(reviewStart), ...screenSpans(stack), light, ...popouts];
  return createScreenTimeline(loader, spans, motions);
}

/** The pages and the review on the device's screen. */
export function paintScreen({ pages, stack }: Parts, { u, v, out, still }: Frame): void {
  pages.paint(v, out, still);
  paintScreenStack(stack, v, still);
  requestUpcoming(stack, u);
}

export const isObservationNear = (u: number): boolean => u > OBSERVATION_AT - REQUEST_AHEAD;

/** 0..1: in during `in`, gone after `out`. */
export const visit = (v: number, times: { in: readonly [number, number]; out: readonly [number, number] }) =>
  smoothstep(v, ...times.in) * (1 - smoothstep(v, ...times.out));
