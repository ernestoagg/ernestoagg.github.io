/** The markup of the strip (components/Strip.astro, Header.astro, Intro.astro). */
import { query, queryAll } from '../lib/dom';

/** One frame of the strip: its button and what it says. */
export interface FrameButton {
  button: HTMLButtonElement;
  name: string;
  tagline: string;
  /** address id of the scene it opens; none on the title frame */
  opens: string | undefined;
  /** text of the view link, when it is not the usual one */
  viewLabel: string | undefined;
  texture: string;
}

export interface StripElements {
  view: HTMLElement;
  canvas: HTMLCanvasElement;
  frames: FrameButton[];
  label: { box: HTMLElement; name: HTMLElement; tagline: HTMLElement };
  viewLink: HTMLAnchorElement;
  announcer: HTMLElement;
  introHint: HTMLButtonElement;
  header: HTMLElement;
  contactLink: HTMLAnchorElement;
  languageLink: HTMLAnchorElement;
}

function readFrame(button: HTMLButtonElement): FrameButton {
  const { name = '', tagline = '', opens, viewLabel, texture = '' } = button.dataset;
  return { button, name, tagline, opens, viewLabel, texture };
}

export function findStripElements(): StripElements {
  const view = query('#strip');
  const header = query('.site-header');
  return {
    view,
    canvas: query<HTMLCanvasElement>('canvas', view),
    frames: queryAll<HTMLButtonElement>('[data-frame]', view).map(readFrame),
    label: {
      box: query('.label'),
      name: query('.label .label-name'),
      tagline: query('.label .label-tagline'),
    },
    viewLink: query<HTMLAnchorElement>('[data-view-link]'),
    announcer: query('[data-announce]'),
    introHint: query<HTMLButtonElement>('.intro-hint'),
    header,
    contactLink: query<HTMLAnchorElement>('[data-contact]', header),
    languageLink: query<HTMLAnchorElement>('[data-lang-switch]', header),
  };
}
