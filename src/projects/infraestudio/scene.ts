/** Inside Infraestudio: the site, the order and the editor until publishing, on the laptop or the phone. */
import { query, setLayer } from '../../scripts/lib/dom';
import { smoothstep } from '../../scripts/lib/math';
import { scalePhone } from '../../scripts/scene/devices';
import { createImageLoader, type ImageLoader } from '../../scripts/scene/image-loader';
import {
  paintScreenStack,
  readScreenStack,
  requestUpcoming,
  screenMotions,
  screenSpans,
} from '../../scripts/scene/screen-stack';
import { createScreenTimeline } from '../../scripts/scene/screen-timeline';
import { createScrollScene } from '../../scripts/scene/scroll-scene';
import {
  captionInScroll,
  createBackdrop,
  measureLaptop,
  PACE,
  placeLaptop,
  placePhone,
} from '../../scripts/scene/two-devices';
import type { Scene } from '../../scripts/scene/types';
import { createPageScrolls } from './page-scroll';
import { createRowReorders } from './row-order';
import { ASIDE, CAPTIONS, FINAL, PHONE_EXIT } from './storyboard';
import { createZoom } from './zoom';

/** The screens of one device and everything that happens on them. */
function createScreens(device: HTMLElement, loader: ImageLoader) {
  const stack = readScreenStack(device);
  const scrolls = createPageScrolls(device);
  const reorders = createRowReorders(device);
  const motions = [...screenMotions(stack), ...reorders.motions, ...scrolls.motions];

  return {
    timeline: createScreenTimeline(loader, screenSpans(stack), motions),
    /** `u` is the scroll position, `v` what can be shown of it */
    paint(u: number, v: number, still: boolean): void {
      requestUpcoming(stack, u);
      paintScreenStack(stack, v, still);
      scrolls.paint(v, still);
      reorders.paint(v, still);
    },
  };
}

export function createInfraestudioScene(dialog: HTMLDialogElement): Scene {
  const loader = createImageLoader(() => scene.repaint());
  const backdrop = createBackdrop(dialog);
  const laptop = query('.infra-laptop', dialog);
  const phone = query('.infra-phone', dialog);
  const web = createScreens(laptop, loader);
  const app = createScreens(phone, loader);
  const zoom = createZoom(laptop);
  let viewport = { vw: 1, vh: 1, narrow: false };
  let laptopWidth = 1;

  function paint(s: number, veil: number, still: boolean): void {
    const u = s / PACE;
    const { vw, vh, narrow } = viewport;
    const aside = smoothstep(u, ...ASIDE);
    backdrop(u, veil, aside, narrow);

    const screens = narrow ? app : web;
    const shown = screens.timeline(u);
    const v = shown ?? 0;
    const staging = { u, veil, still, vw, vh, aside, ready: shown !== null };
    if (narrow) {
      setLayer(laptop, 0);
      placePhone(phone, PHONE_EXIT, staging);
    } else {
      setLayer(phone, 0);
      placeLaptop(laptop, laptopWidth, staging);
      zoom(v, still);
    }
    screens.paint(u, v, still);
  }

  const scene = createScrollScene(dialog, {
    measure(vw, vh, narrow) {
      viewport = { vw, vh, narrow };
      scalePhone(query('.phone', phone), vw, vh, narrow);
      laptopWidth = measureLaptop(laptop, vw, vh);
    },
    paint,
    captions: CAPTIONS.map(captionInScroll),
    final: [FINAL[0] * PACE, FINAL[1] * PACE],
  });
  return scene;
}
