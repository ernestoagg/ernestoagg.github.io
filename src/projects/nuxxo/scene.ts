/** Inside Nuxxo: the app on the phone, then the website on a laptop with the phone in front. */
import { query, queryAll } from '../../scripts/lib/dom';
import { createImageLoader } from '../../scripts/scene/image-loader';
import { createScrollScene, type ScrollScene } from '../../scripts/scene/scroll-scene';
import type { Scene } from '../../scripts/scene/types';
import { createApp } from './app';
import { createStaging } from './staging';
import { CAPTIONS, FINAL, SCENE_LENGTH, scrollToStory, WEB_START } from './storyboard';
import { createWeb } from './web';

export function createNuxxoScene(dialog: HTMLDialogElement): Scene {
  dialog.style.setProperty('--total', SCENE_LENGTH.toFixed(3));
  const loader = createImageLoader(() => scene.repaint());
  const stage = createStaging(dialog);
  const webImages = queryAll<HTMLImageElement>('.nx-web img', query('.nx-laptop', dialog));
  const app = createApp(dialog, loader, webImages);
  const web = createWeb(dialog);
  /* changes with the orientation; createScrollScene reads it on every paint */
  const final: [number, number] = [WEB_START + FINAL.wide[0], WEB_START + FINAL.wide[1]];

  const scene: ScrollScene = createScrollScene(dialog, {
    measure(vw, vh, narrow) {
      const [from, to] = narrow ? FINAL.narrow : FINAL.wide;
      final[0] = WEB_START + from;
      final[1] = WEB_START + to;
      stage.measure(vw, vh, narrow);
    },
    paint(s, veil, still) {
      const w = s - WEB_START;
      /* the app does not go past what it has decoded, and no device is shown with nothing on it */
      const u = app.shownAt(scrollToStory(s));
      const webReady = w <= 2 || loader.ready(webImages);
      stage.paint(s, veil, still, { app: u !== null, web: webReady });
      app.paint(u ?? 0, still);
      web(w, still);
    },
    captions: CAPTIONS.map((caption) => caption.timing),
    final,
  });
  return scene;
}
