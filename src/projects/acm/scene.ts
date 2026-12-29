/** Inside ACM: from loose links to the approved valuation, on the laptop (in portrait, on the phone). */
import { query } from '../../scripts/lib/dom';
import { smoothstep } from '../../scripts/lib/math';
import { createImageLoader } from '../../scripts/scene/image-loader';
import { createScrollScene } from '../../scripts/scene/scroll-scene';
import { captionInScroll, createBackdrop, PACE } from '../../scripts/scene/two-devices';
import type { Scene } from '../../scripts/scene/types';
import { createLaptopSide } from './laptop-side';
import { createPhoneSide } from './phone-side';
import { ASIDE, CAPTIONS, FINAL, LIGHT_BACK, LIGHT_OUT } from './storyboard';

export function createAcmScene(dialog: HTMLDialogElement): Scene {
  const loader = createImageLoader(() => scene.repaint());
  const backdrop = createBackdrop(dialog);
  const dim = query('.acm-dim', dialog);
  const laptop = createLaptopSide(dialog, loader);
  const phone = createPhoneSide(dialog, loader);
  let viewport = { vw: 1, vh: 1, narrow: false };

  function paint(s: number, veil: number, still: boolean): void {
    const u = s / PACE;
    const { vw, vh, narrow } = viewport;
    const [side, other] = narrow ? [phone, laptop] : [laptop, phone];
    const aside = smoothstep(u, ...ASIDE);
    backdrop(u, veil, aside, narrow);

    const shown = side.timeline(u);
    const v = shown ?? 0;
    const out = smoothstep(v, ...LIGHT_OUT) * (1 - smoothstep(v, ...LIGHT_BACK));
    const staging = { u, veil, still, vw, vh, aside };
    other.hide();
    side.place({ ...staging, ready: shown !== null });
    const lifted = side.paint({ ...staging, v, out });
    dim.style.opacity = (0.74 * lifted * veil).toFixed(3);
  }

  const scene = createScrollScene(dialog, {
    measure(vw, vh, narrow) {
      viewport = { vw, vh, narrow };
      phone.measure(vw, vh, narrow);
      laptop.measure(vw, vh, narrow);
    },
    paint,
    captions: CAPTIONS.map(captionInScroll),
    final: [FINAL[0] * PACE, FINAL[1] * PACE],
  });
  return scene;
}
