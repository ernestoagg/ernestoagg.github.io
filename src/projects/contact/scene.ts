/** Inside "Experience and contact": up the stairs towards the doors. */
import { query } from '../../scripts/lib/dom';
import { clamp, lerp, smoothstep } from '../../scripts/lib/math';
import { createScrollScene } from '../../scripts/scene/scroll-scene';
import type { Scene } from '../../scripts/scene/types';
import * as story from './storyboard';

interface Viewport {
  h: number;
  narrow: boolean;
}

/** The camera climbs the photo towards the doors, and the light changes on the way. */
function createClimb(dialog: HTMLDialogElement) {
  const sharp = query('.scene-sharp', dialog);
  const glow = query('.ct-glow', dialog);
  const shade = query('.ct-shade', dialog);

  return (s: number, veil: number, still: boolean, { h, narrow }: Viewport): void => {
    /* coming in and out the photo has to match the frame: the climb grows with what is inside */
    const inside = veil * veil * (3 - 2 * veil);
    const arrived = smoothstep(s, ...story.ARRIVAL);
    const t = clamp(s / story.CLIMB_END, 0, 1);
    /* constant halfway up, gentle when starting and arriving */
    const climbed = still ? 0 : lerp(t, t * t * (3 - 2 * t), 0.5) * inside;
    /* a bit less in portrait: the doors would fill the screen with white */
    const scale = lerp(1, narrow ? 1.3 : 1.65, climbed);
    const lift = (0.5 - story.DOORS_AT[narrow ? 'narrow' : 'wide']) * h * climbed;
    sharp.style.transform = still ? '' : `translateY(${-lift}px) scale(${scale})`;
    const dimmed = still ? 0.62 : narrow ? 0.22 : 0.18;
    sharp.style.opacity = (1 - dimmed * arrived * inside).toFixed(3);
    shade.style.opacity = (smoothstep(s, ...story.SHADE_IN) * inside).toFixed(3);
    /* never up to white */
    glow.style.opacity = (smoothstep(s, ...story.GLOW_IN) * inside * (1 - 0.6 * arrived)).toFixed(3);
  };
}

export function createContactScene(dialog: HTMLDialogElement): Scene {
  const climb = createClimb(dialog);
  let viewport: Viewport = { h: 1, narrow: false };

  return createScrollScene(dialog, {
    measure(_w, h, narrow) {
      viewport = { h, narrow };
    },
    paint(s, veil, still) {
      climb(s, veil, still, viewport);
    },
    captions: story.CAPTIONS,
    final: story.FINAL,
  });
}
