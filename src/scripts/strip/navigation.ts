/** The address rules: Back, Forward, a typed #id, and going to "Contact" from anywhere. */
import type { Intro } from '../intro/intro';
import type { Openings } from '../scene/openings';
import type { StripElements } from './elements';
import type { Strip } from './strip';

export interface Navigation {
  contact(): void;
  /** Whether the current history entry asks for contact already scrolled to the end. */
  atEnd(): boolean;
  /** "Contact" asked during the intro is forgotten once the hand takes the intro. */
  forgetContact(): void;
}

interface Options {
  strip: Strip;
  openings: Openings;
  intro: Intro;
  elements: StripElements;
}

export function createNavigation({ strip, openings, intro, elements }: Options): Navigation {
  /** "Contact" was asked for with the intro on */
  let afterIntro = false;
  const atEnd = (): boolean => (history.state as { final?: boolean } | null)?.final !== false;

  function openContactOnArrival(): void {
    const { contact } = openings;
    // from the strip it travels to its frame first and opens already at the top
    strip.goToThen(contact.index, () => {
      contact.open(elements.frames[contact.index]!.button, { final: true });
      contact.toEnd();
    });
  }

  /** From a project: its history entry becomes the contact one, without adding another. */
  function switchToContact(): void {
    const { contact } = openings;
    const current = openings.active()!;
    const own = (history.state as { scene?: string } | null)?.scene === current.id;
    history.replaceState(own ? { scene: contact.id, final: true } : null, '', `#${contact.id}`);
    current.cut();
    strip.jumpTo(contact.index);
    contact.show('content');
    contact.toEnd();
  }

  function contact(): void {
    if (intro.active) {
      strip.settle.cancel();
      afterIntro = true;
      intro.complete(true);
      strip.wake();
      return;
    }
    const current = openings.active();
    if (current === openings.contact) current.toEnd();
    else if (current) switchToContact();
    else openContactOnArrival();
  }

  /** The address changed on its own. */
  function follow(): void {
    const wanted = openings.byHash(location.hash);
    const current = openings.active();
    strip.cancelArrival();
    afterIntro = false;
    if (!wanted) {
      current?.hide();
      return;
    }
    intro.cut();
    strip.wake();
    if (wanted === current) {
      wanted.show(true);
      return;
    }
    current?.cut();
    if (!strip.isCentred(wanted.index)) strip.jumpTo(wanted.index);
    wanted.show(!current);
    if (wanted === openings.contact && atEnd()) wanted.toEnd();
  }

  strip.beforeArrival = () => {
    if (!afterIntro || intro.active) return;
    afterIntro = false;
    contact();
  };
  // on the next turn: going to an #id, the browser moves the focus after telling
  window.addEventListener('popstate', () => setTimeout(follow));
  elements.contactLink.addEventListener('click', (e) => {
    e.preventDefault();
    contact();
  });

  return {
    contact,
    atEnd,
    forgetContact: () => (afterIntro = false),
  };
}
