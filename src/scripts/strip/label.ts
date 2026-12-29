/** What is written under the frame under the lamp, its view link, and the live region that reads it. */
import type { Openings } from '../scene/openings';
import type { StripElements } from './elements';

export interface Label {
  /** Writes the label of frame `i`, if it is not the written one. */
  show(i: number): void;
  fade(opacity: number): void;
  /** Reads frame `i` out, if it is not the last one read. */
  announce(i: number): void;
}

export function createLabel(
  { frames, label, viewLink, announcer }: StripElements,
  openings: Openings,
): Label {
  let written = -1;
  let announced = 0;

  return {
    show(i) {
      if (i === written) return;
      written = i;
      const frame = frames[i]!;
      label.name.textContent = frame.name;
      label.tagline.textContent = frame.tagline;
      frames.forEach(({ button }, n) =>
        n === i ? button.setAttribute('aria-current', 'true') : button.removeAttribute('aria-current'),
      );
      const opening = openings.at(i);
      viewLink.hidden = !opening;
      viewLink.textContent = frame.viewLabel ?? viewLink.dataset['label']!;
      if (opening) {
        viewLink.href = `#${opening.id}`;
        opening.preload();
      }
    },
    fade(opacity) {
      label.box.style.opacity = viewLink.style.opacity = String(opacity);
    },
    announce(i) {
      if (i === announced) return;
      announced = i;
      const { name, tagline } = frames[i]!;
      announcer.textContent = tagline ? `${name}. ${tagline}` : name;
    },
  };
}
