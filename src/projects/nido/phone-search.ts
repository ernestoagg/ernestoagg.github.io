/** The search box of the phone's map: tap, type, pick and, on tapping outside, a summary of the choice. */
import { query, setLayer } from '../../scripts/lib/dom';
import { progress, smoothstep } from '../../scripts/lib/math';
import type { NidoData } from './scene-data';
import { PHONE } from './storyboard';

export function createPhoneSearch(view: HTMLElement, { areas, twoAreas, havana }: NidoData) {
  const field = query('.np-where', view);
  const summary = query('[data-summary]', field);
  const typing = query('[data-typing]', field);
  const typed = query('[data-typed-area]', field);
  const addPlace = query('[data-add-place]', field);
  const menu = query('.np-places', view);
  const chips = ['havana', 'vedado', 'miramar'].map((name) => query(`[data-chip="${name}"]`, menu));
  const vedado = query('[data-suggested="vedado"]', menu);
  const miramar = query('[data-suggested="miramar"]', menu);

  return (s: number): void => {
    const chosen = PHONE.chips.filter((at) => s >= at).length;
    const focused = s >= 2.45 && s < 3.99;
    field.classList.toggle('is-focused', focused);
    summary.style.display = focused ? 'none' : '';
    summary.textContent = chosen > 1 ? twoAreas : chosen ? areas[0] : havana;
    const letters = chosen === 0 ? progress(s, 2.56, 2.72) : chosen === 1 ? progress(s, 3.42, 3.55) : 0;
    const name = areas[chosen ? 1 : 0];
    const written = name.slice(0, Math.round(letters * name.length));
    typed.textContent = written;
    typing.style.display = focused ? 'flex' : 'none';
    addPlace.style.display = focused && !written ? 'block' : 'none';
    setLayer(menu, smoothstep(s, 2.46, 2.53) * (1 - smoothstep(s, 3.99, 4.04)));
    chips.forEach(
      (chip, i) => (chip.style.display = (i === 0 ? chosen === 0 : chosen >= i) ? 'flex' : 'none'),
    );
    vedado.style.display = s >= 2.66 && chosen === 0 ? 'flex' : 'none';
    miramar.style.display = s >= 3.49 && chosen === 1 ? 'flex' : 'none';
  };
}
