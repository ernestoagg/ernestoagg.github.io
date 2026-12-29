/** Everything that moves on the phone, in story units. */
import { query, queryAll } from '../../scripts/lib/dom';
import type { ImageLoader } from '../../scripts/scene/image-loader';
import { createScreenTimeline, cutOpacity, stackSpans } from '../../scripts/scene/screen-timeline';
import { createAnalytics } from './analytics';
import { createFinger } from './finger';
import { createLongScreens } from './long-screens';
import { createPayment } from './payment';
import { createScreenStack, type Layer } from './screen-stack';
import { createSignature } from './signature';
import { CUT, SCREENS } from './storyboard';

const cuts = SCREENS.filter((screen) => screen.transition === 'cut').map((screen) => screen.at);

/** Holds the app back until the captures due are decoded. */
function createTimeline(
  dialog: HTMLDialogElement,
  loader: ImageLoader,
  layers: Layer[],
  extra: HTMLImageElement[],
) {
  const status = query<HTMLImageElement>('.nx-status', dialog);
  return createScreenTimeline(
    loader,
    stackSpans(
      layers.map(({ el, at, duration }) => ({
        at,
        duration,
        imgs: [...queryAll<HTMLImageElement>('img', el), status],
      })),
    ),
    [
      ...layers.map(({ at, duration }) => [at, at + duration] as const),
      ...cuts.map((c) => [c - CUT.end, c + CUT.end] as const),
    ],
    extra,
  );
}

/** `after`: captures that the scene shows once the app is done */
export function createApp(dialog: HTMLDialogElement, loader: ImageLoader, after: HTMLImageElement[]) {
  const stack = createScreenStack(dialog);
  const cut = query('.nx-cut', dialog);
  const finger = createFinger(dialog);
  const parts = [
    createLongScreens(stack.layers),
    createSignature(dialog),
    createPayment(dialog),
    createAnalytics(dialog),
  ];

  return {
    /** The story time that can be shown for `u`; null while there is nothing to show. */
    shownAt: createTimeline(dialog, loader, stack.layers, after),
    paint(u: number, still: boolean): void {
      stack.paint(u, still);
      cut.style.opacity = cutOpacity(u, cuts, CUT).toFixed(3);
      finger(u);
      for (const paint of parts) paint(u, still);
    },
  };
}
