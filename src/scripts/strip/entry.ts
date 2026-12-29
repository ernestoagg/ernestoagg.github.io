/**
 * The way in: the intro or, once seen, the entrance from black.
 * With #nuxxo (or any other id) in the address one goes straight in, without animation.
 */
import type { Intro } from '../intro/intro';
import type { Openings } from '../scene/openings';
import { takeInheritedFrame } from './language-switch';
import type { Navigation } from './navigation';
import type { Strip } from './strip';

interface Options {
  strip: Strip;
  intro: Intro;
  openings: Openings;
  navigation: Navigation;
  reducedMotion: MediaQueryList;
  /** was there a gesture while the film was loading? */
  earlyGesture: (() => boolean) | undefined;
}

export function enter({ strip, intro, openings, navigation, reducedMotion, earlyGesture }: Options): void {
  const inherited = takeInheritedFrame();
  const direct = openings.byHash(location.hash);
  if (direct) strip.place(direct.index);
  else if (inherited) strip.place(strip.clampFrame(Number(inherited)));
  else if (!intro.active && !reducedMotion.matches) strip.startEntrance();
  if (direct || inherited) intro.cut();
  strip.measure();
  if (earlyGesture?.()) intro.complete();
  if (direct) {
    direct.show(false);
    if (direct === openings.contact && navigation.atEnd()) direct.toEnd();
    strip.paint();
  }
  strip.wake();
}
