/** Changing language keeps the place: the #id of the address and the frame of the strip. */
import type { Intro } from '../intro/intro';
import { forget, FRAME_KEY, INTRO_KEY, readStored, store } from '../lib/storage';
import type { Strip } from './strip';

export function bindLanguageSwitch(link: HTMLAnchorElement, strip: Strip, intro: Intro): void {
  link.addEventListener('click', () => {
    link.hash = location.hash;
    // on the intro, the other language starts with it too
    if (intro.active && intro.target < 1) forget(INTRO_KEY);
    else store(FRAME_KEY, String(strip.target()));
  });
}

/** The frame the strip was on in the other language, only once. */
export function takeInheritedFrame(): string | null {
  const frame = readStored(FRAME_KEY);
  forget(FRAME_KEY);
  return frame;
}
