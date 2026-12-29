/** Arrows, Home, End and Enter on the strip; almost any key on the intro. */
import { isIntroKey } from '../intro/early-gesture';
import type { Intro } from '../intro/intro';
import type { Openings } from '../scene/openings';
import type { StripElements } from './elements';
import type { Strip } from './strip';

interface Options {
  elements: StripElements;
  strip: Strip;
  intro: Intro;
  openings: Openings;
  reducedMotion: MediaQueryList;
}

/** The frame a key asks for, possibly past an end; `undefined` for other keys. */
function wantedFrame(key: string, from: number, end: number): number | undefined {
  if (key === 'ArrowRight' || key === 'ArrowDown') return from + 1;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return from - 1;
  if (key === 'Home') return 0;
  if (key === 'End') return end;
  return undefined;
}

export function bindKeyboardInput({ elements, strip, intro, openings, reducedMotion }: Options): void {
  const { frames, viewLink } = elements;

  function passIntro(e: KeyboardEvent): void {
    if (openings.active() || !isIntroKey(e, reducedMotion.matches)) return;
    e.preventDefault();
    strip.settle.cancel();
    intro.complete();
    strip.wake();
  }

  /** Enter with nothing focused opens what is under the lamp. */
  function openUnderLamp(): void {
    const i = strip.target();
    const opening = openings.at(i);
    if (opening && strip.isCentred(i)) opening.open(viewLink, { final: false });
  }

  function move(e: KeyboardEvent): void {
    const i = wantedFrame(e.key, strip.target(), strip.end);
    if (i === undefined) return;
    e.preventDefault();
    // already at the end: one jolt per press, which holding the key does not pile up
    const stuck = (e.key === 'Home' || e.key === 'End') && i === strip.target();
    if (i < 0 || i > strip.end || stuck) {
      if (!e.repeat) strip.nudge(i <= 0 ? -1 : 1);
    } else strip.goTo(i);
    // if the focus is on the strip, it goes along with the film
    if (document.activeElement?.hasAttribute('data-frame'))
      frames[strip.clampFrame(i)]!.button.focus({ preventScroll: true });
  }

  window.addEventListener('keydown', (e) => {
    if (intro.active) return passIntro(e);
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || openings.active()) return;
    if (e.key === 'Enter' && document.activeElement === document.body) openUnderLamp();
    else move(e);
  });
}
