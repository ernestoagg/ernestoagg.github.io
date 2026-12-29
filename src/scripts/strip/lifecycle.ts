/** The page around the strip: hidden tab, lost WebGL context, resizes and changes of screen density. */
import type { Film } from '../film/film';
import type { Intro } from '../intro/intro';
import type { Openings } from '../scene/openings';
import type { StripElements } from './elements';
import type { Strip } from './strip';

interface Options {
  elements: StripElements;
  film: Film;
  strip: Strip;
  intro: Intro;
  openings: Openings;
}

export function bindLifecycle({ elements, film, strip, intro, openings }: Options): void {
  const { view, canvas } = elements;
  const root = document.documentElement;

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      strip.settle.flush();
      strip.pause();
    } else strip.wake();
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    strip.pause();
    openings.active()?.cut();
    intro.cut();
    root.classList.remove('js'); // meanwhile, the photos in a row
  });
  canvas.addEventListener('webglcontextrestored', () => {
    if (!film.mount()) return;
    root.classList.add('js');
    strip.measure();
    strip.wake();
  });
  new ResizeObserver(() => {
    if (view.clientWidth) strip.measure();
  }).observe(view);
  matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener('change', () =>
    strip.measure(),
  );
}
