/** Clicks and focus: frames, the view link and the intro hint. */
import type { Intro } from '../intro/intro';
import type { Openings } from '../scene/openings';
import type { StripElements } from './elements';
import type { PointerInput } from './pointer-input';
import type { Strip } from './strip';

interface Options {
  elements: StripElements;
  strip: Strip;
  intro: Intro;
  openings: Openings;
  pointer: PointerInput;
}

export function bindClickInput({ elements, strip, intro, openings, pointer }: Options): void {
  const { view, frames, viewLink, introHint } = elements;

  // mouse and finger already passed it on release; this is for the keyboard
  introHint.addEventListener('click', (e) => {
    if (pointer.swallows(e)) return;
    intro.complete();
    strip.wake();
  });

  function activate(i: number): void {
    // frame 0, already centred, goes back to the intro
    if (i === 0 && strip.isCentred(0)) {
      strip.settle.cancel();
      intro.restart();
      strip.wake();
      return;
    }
    const opening = openings.at(i);
    if (opening && strip.isCentred(i)) opening.open(frames[i]!.button, { final: false });
    else strip.goTo(i);
  }

  frames.forEach(({ button }, i) => {
    button.addEventListener('click', (e) => {
      if (!pointer.swallows(e)) activate(i);
    });
    button.addEventListener('focus', () => {
      if (button.matches(':focus-visible')) strip.goTo(i);
    });
  });
  // the browser must not scroll the view to show a focused button
  view.addEventListener('scroll', () => view.scrollTo(0, 0));

  viewLink.addEventListener('click', (e) => {
    e.preventDefault();
    openings.at(strip.frameUnderLamp())?.open(viewLink, { final: false });
  });
}
