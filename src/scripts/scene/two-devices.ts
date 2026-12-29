/**
 * The staging of the scenes that show a laptop in landscape and a phone in portrait: the photo recedes, the
 * device comes up from below and, at the end, makes room for the final text.
 */
import { query, setLayer } from '../lib/dom';
import { lerp, smoothstep } from '../lib/math';
import { laptopWidth, scaleLaptop } from './devices';
import type { CaptionTiming } from './scroll-scene';

/** screens of scroll per unit of the scene's clock */
export const PACE = 0.83;
/** share of the viewport height the phone sits above the centre */
export const PHONE_LIFT = 0.055;

export const captionInScroll = ([in0, in1, out0, out1]: CaptionTiming): CaptionTiming => [
  in0 * PACE,
  in1 * PACE,
  out0 * PACE,
  out1 * PACE,
];

export interface Staging {
  u: number;
  veil: number;
  still: boolean;
  vw: number;
  vh: number;
  /** 0..1: the device making room for the final text */
  aside: number;
  /** is there anything decoded to show on its screen? */
  ready: boolean;
}

export function createBackdrop(dialog: HTMLDialogElement) {
  const sharp = query('.scene-sharp', dialog);
  const light = query('.scene-light', dialog);

  return (u: number, veil: number, aside: number, narrow: boolean): void => {
    const away = smoothstep(u, 0.2, 0.9);
    sharp.style.opacity = lerp(1, 1 - away, veil).toFixed(3);
    light.style.opacity = (away * veil * (narrow ? 1 : 1 - 0.66 * aside)).toFixed(3);
  };
}

const entrance = (u: number): number => smoothstep(u, 0.35, 0.95);
const appearance = (enter: number, still: boolean): number => (still ? enter : Math.min(1, enter * 3));

/** Sizes the laptop for the viewport and returns its width in px. */
export function measureLaptop(device: HTMLElement, vw: number, vh: number): number {
  const width = laptopWidth(vw, vh, { widthShare: 0.66, max: 960, heightShare: 0.68 });
  scaleLaptop(query('.laptop', device), width);
  return width;
}

/** In landscape it ends small on the left. */
export function placeLaptop(device: HTMLElement, width: number, staging: Staging): void {
  const { u, veil, still, vw, vh, aside, ready } = staging;
  const enter = entrance(u);
  const small = Math.min(width * 0.55, vw * 0.38) / width;
  let x = still ? 0 : -vw * 0.27 * aside;
  let scale = still ? 1 : lerp(1, small, aside);
  let shown = appearance(enter, still);
  if (still) {
    // with reduced motion it fades out and back in already in its place
    const moved = aside >= 0.5;
    x = moved ? -vw * 0.27 : 0;
    scale = moved ? small : 1;
    shown *= Math.abs(2 * aside - 1);
  }
  if (!ready) shown = 0;
  const below = still ? 0 : (1 - enter) * vh * 0.8;
  setLayer(device, shown * veil, `translate(-50%, -50%) translate(${x}px, ${below}px) scale(${scale})`);
}

/** In portrait it leaves altogether during `exit`: the final text, with its list, takes its place. */
export function placePhone(device: HTMLElement, exit: readonly [number, number], staging: Staging): void {
  const { u, veil, still, vh, aside, ready } = staging;
  const enter = entrance(u);
  let y = (still ? 0 : (1 - enter) * vh * 0.75) - vh * PHONE_LIFT;
  let scale = 1;
  let shown = appearance(enter, still) * (1 - smoothstep(u, ...exit));
  if (!still) {
    y -= aside * vh * 0.05;
    scale = lerp(1, 0.8, aside);
  }
  if (!ready) shown = 0;
  setLayer(device, shown * veil, `translate(-50%, -50%) translate(0px, ${y}px) scale(${scale})`);
}
