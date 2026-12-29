/** Browser entry: the strip, or the static list of photos if it cannot run. */
import { setUpCopyButtons } from '../projects/contact/copy-email';
import { SCENE_FACTORIES } from '../projects/scenes';
import { startStrip } from './strip/start';

// it also works in the static version, without WebGL
setUpCopyButtons();

startStrip(SCENE_FACTORIES).catch((error: unknown) => {
  document.documentElement.classList.remove('js');
  console.warn('Strip without film:', error);
});
