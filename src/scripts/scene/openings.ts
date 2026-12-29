/** The frames that open, each one with its scene. */
import { query } from '../lib/dom';
import { SceneOpening, type Opening, type OpeningOptions } from './opening';
import type { SceneFactory } from './types';

/** the frame "Contact" travels to */
const CONTACT_ID = 'contacto';

export interface Openings {
  /** the one open or opening */
  active(): Opening | undefined;
  /** the one on frame `index`, if it opens */
  at(index: number): Opening | undefined;
  /** the one the address points to */
  byHash(hash: string): Opening | undefined;
  readonly contact: Opening;
}

type Shared = Omit<OpeningOptions, 'id' | 'index' | 'dialog' | 'scene'>;

/** `ids[i]` is what frame `i` opens, if anything. */
export function createOpenings(
  ids: (string | undefined)[],
  factories: Readonly<Record<string, SceneFactory>>,
  shared: Shared,
): Openings {
  const byIndex = new Map<number, Opening>();
  ids.forEach((id, index) => {
    if (id === undefined) return;
    const factory = factories[id];
    if (!factory) throw new Error(`No scene for #${id}`);
    const dialog = query<HTMLDialogElement>(`dialog[data-scene="${id}"]`);
    const scene = factory(dialog);
    byIndex.set(index, new SceneOpening({ ...shared, id, index, dialog, scene }));
  });
  const all = [...byIndex.values()];
  const contact = all.find((o) => o.id === CONTACT_ID);
  if (!contact) throw new Error('No contact frame');
  return {
    contact,
    active: () => all.find((o) => o.active),
    at: (index) => byIndex.get(index),
    byHash: (hash) => all.find((o) => hash === `#${o.id}`),
  };
}
