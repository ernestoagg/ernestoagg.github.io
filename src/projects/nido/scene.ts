/** Inside Nido: the web on a laptop and then on a phone; in portrait, everything on the phone. */
import { query } from '../../scripts/lib/dom';
import { smoothstep } from '../../scripts/lib/math';
import { laptopWidth, scaleLaptop, scalePhone } from '../../scripts/scene/devices';
import { createScrollScene } from '../../scripts/scene/scroll-scene';
import type { Scene } from '../../scripts/scene/types';
import { createMaps } from './map';
import { createPhoneFilters } from './phone-filters';
import { createPhoneScreens } from './phone-screens';
import { readSceneData } from './scene-data';
import { createSearchTyping } from './search-typing';
import { createStaging, type Viewport } from './staging';
import * as story from './storyboard';
import { createWebDemo } from './web-demo';

/** Puts the parts together: what each shows at `s`, in landscape or in portrait. */
function createPainter(dialog: HTMLDialogElement, viewport: Viewport) {
  const data = readSceneData(dialog);
  const staging = createStaging(dialog);
  const typing = createSearchTyping(dialog, data.havana);
  const web = createWebDemo(dialog, data.areas);
  const maps = createMaps(dialog, data.map);
  const screens = createPhoneScreens(dialog);
  const filters = createPhoneFilters(dialog, data);
  const scroller = query('.np-scroller', dialog);

  return (s: number, veil: number, still: boolean): void => {
    staging.backdrop(s, veil);
    typing(s);
    if (!viewport.narrow) {
      staging.wide(s, veil, still, viewport);
      web(s, still);
      maps(s, story.WIDE_MAP_AT, still);
      screens.showResults();
    } else {
      staging.narrow(s, veil, still, viewport);
      screens.walk(s, still);
      maps(s, story.NARROW_MAP_AT, still);
    }
    filters(s, still);
    // the list slides gently
    scroller.style.transform = `translateY(${-390 * smoothstep(s, 6.83, 7.28)}px)`;
  };
}

export function createNidoScene(dialog: HTMLDialogElement): Scene {
  const laptop = query('.laptop', dialog);
  const phone = query('.phone', dialog);
  const viewport: Viewport = { w: 1, h: 1, narrow: false };

  return createScrollScene(dialog, {
    measure(w, h, narrow) {
      Object.assign(viewport, { w, h, narrow });
      scalePhone(phone, w, h, narrow);
      scaleLaptop(laptop, laptopWidth(w, h, { widthShare: 0.62, max: 880, heightShare: 0.66 }));
    },
    paint: createPainter(dialog, viewport),
    captions: story.CAPTIONS,
    final: story.FINAL,
  });
}
