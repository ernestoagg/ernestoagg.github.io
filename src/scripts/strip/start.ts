/** Builds the strip and connects it to its inputs, the address and the page. */
import { createFilm } from '../film/film';
import { loadPhotos } from '../film/textures';
import { rememberEarlyGesture } from '../intro/early-gesture';
import { Intro } from '../intro/intro';
import { createOpenings } from '../scene/openings';
import type { SceneFactory } from '../scene/types';
import { bindClickInput } from './click-input';
import { findStripElements } from './elements';
import { enter } from './entry';
import { bindKeyboardInput } from './keyboard-input';
import { bindLanguageSwitch } from './language-switch';
import { bindLifecycle } from './lifecycle';
import { createNavigation } from './navigation';
import { bindPointerInput } from './pointer-input';
import { Strip } from './strip';
import { bindWheelInput } from './wheel-input';

export async function startStrip(scenes: Readonly<Record<string, SceneFactory>>): Promise<void> {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const elements = findStripElements();
  const { view, canvas, frames, viewLink } = elements;

  // the intro shows without waiting for the film
  const intro = new Intro(view, reducedMotion, frames[0]!.button);
  const earlyGesture = intro.active ? rememberEarlyGesture(view, reducedMotion) : undefined;

  const photos = await loadPhotos(frames.map((f) => f.texture));
  const film = createFilm(canvas, photos);
  if (!film) throw new Error('No WebGL2');

  const openings = createOpenings(
    frames.map((f) => f.opens),
    scenes,
    {
      reducedMotion,
      background: [view, elements.header],
      origin: viewLink,
      onChange: () => {
        // it also tells when preloading ends, with the strip still in charge
        if (openings.active()) strip.settle.flush();
        strip.wake();
      },
      onClose: () => strip.wake(),
      onContact: () => navigation.contact(),
    },
  );
  const strip: Strip = new Strip({ elements, film, intro, openings, reducedMotion });
  const navigation = createNavigation({ strip, openings, intro, elements });

  bindWheelInput({ view, strip, intro, openings, reducedMotion });
  const onIntroGrab = () => navigation.forgetContact();
  const pointer = bindPointerInput({ view, strip, intro, reducedMotion, onIntroGrab });
  bindClickInput({ elements, strip, intro, openings, pointer });
  bindKeyboardInput({ elements, strip, intro, openings, reducedMotion });
  bindLifecycle({ elements, film, strip, intro, openings });
  bindLanguageSwitch(elements.languageLink, strip, intro);
  enter({ strip, intro, openings, navigation, reducedMotion, earlyGesture });
}
