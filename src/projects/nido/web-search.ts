/** The search bar over the web results: districts are typed, picked and become tags. */
import { query, setLayer } from '../../scripts/lib/dom';
import { progress, smoothstep } from '../../scripts/lib/math';
import { WEB } from './storyboard';

export function createHeaderSearch(site: HTMLElement, areas: readonly [string, string]) {
  const field = query('[data-pointer="field"]', site);
  const idle = query('[data-idle]', field);
  const chips = areas.map((_, i) => query(`[data-chip="${i ? 'miramar' : 'vedado'}"]`, field));
  const pin = query('.nd-where-pin', field);
  const typing = query('[data-typing]', field);
  const typed = query('[data-typed-area]', field);
  const vedado = query('[data-suggested="vedado"]', site);
  const miramar = query('[data-suggested="miramar"]', site);
  const [first, second] = WEB.chips;

  function paint(s: number): void {
    const chosen = WEB.chips.filter((at) => s >= at).length;
    const writing = (s >= 2.42 && s < first) || (s >= 3.44 && s < second);
    idle.style.display = chosen || writing ? 'none' : '';
    chips.forEach((chip, i) => (chip.style.display = i < chosen ? 'flex' : 'none'));
    pin.style.display = chosen ? 'none' : '';
    typing.style.display = writing ? 'flex' : 'none';
    const letters = chosen ? progress(s, 3.46, 3.58) : progress(s, 2.46, 2.6);
    const name = areas[chosen ? 1 : 0];
    if (writing) typed.textContent = name.slice(0, Math.round(letters * name.length));
    setLayer(vedado, smoothstep(s, 2.55, 2.6) * (1 - smoothstep(s, 2.73, 2.78)));
    setLayer(miramar, smoothstep(s, 3.52, 3.56) * (1 - smoothstep(s, 3.69, 3.74)));
  }

  return { paint, field, vedado, miramar };
}
