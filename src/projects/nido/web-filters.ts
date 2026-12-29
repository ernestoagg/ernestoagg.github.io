/** Choosing districts and filtering on the web: the panel, and the cards that change with each choice. */
import { query, queryAll, setLayer } from '../../scripts/lib/dom';
import { lerp, smoothstep } from '../../scripts/lib/math';
import { LAPTOP_SCREEN } from '../../scripts/scene/devices';
import { createFilterMarks } from './filter-marks';
import { CARD_SLOTS, WEB, WEB_TAPS, type PointerTarget } from './storyboard';
import { createTaps } from './taps';
import { createHeaderSearch } from './web-search';

/** distance in points between two slots of the two-column grid */
const SLOT = { x: 348, y: 422 };
const PANEL_WIDTH = 420;

/** Title and cards change at once; the ones that come in light up. */
function createResults(site: HTMLElement) {
  const titles = queryAll('.nw-count > span', site);
  const cards = queryAll('.nw-card', site);
  const changes = [...WEB.chips, WEB.applied];

  return (s: number): void => {
    const state = changes.filter((at) => s >= at).length;
    const since = changes[state - 1];
    const lit = since === undefined ? 1 : lerp(0.35, 1, smoothstep(s, since, since + 0.08));
    titles.forEach((title, i) => (title.style.opacity = i === state ? lit.toFixed(3) : '0'));
    cards.forEach((card, i) => {
      const slot = CARD_SLOTS[state]![i]!;
      card.style.visibility = slot < 0 ? 'hidden' : '';
      card.style.opacity = i ? lit.toFixed(3) : '';
      const x = SLOT.x * ((slot % 2) - (i % 2));
      const y = SLOT.y * (Math.floor(slot / 2) - Math.floor(i / 2));
      card.style.transform = slot < 0 ? '' : `translate(${x}px, ${y}px)`;
    });
  };
}

export function createWebFilters(site: HTMLElement, areas: readonly [string, string]) {
  const search = createHeaderSearch(site, areas);
  const results = createResults(site);
  const taps = createTaps(site, WEB_TAPS);
  const panel = query('.nw-panel', site);
  const marks = createFilterMarks(panel);
  const button = query('[data-filters]', site);
  const clear = query('[data-clear]', site);

  function paint(s: number, still: boolean): void {
    search.paint(s);
    taps(s);
    const [from, to, outFrom, outTo] = WEB.panel;
    const open = smoothstep(s, from, to) * (1 - smoothstep(s, outFrom, outTo));
    setLayer(panel, open, still ? '' : `translateY(${(1 - open) * -10}px)`);
    marks(s, WEB.checks);
    button.classList.toggle('is-active', s >= WEB.apply);
    clear.style.visibility = s >= WEB.apply ? 'inherit' : '';
    results(s);
  }

  /** The suggestions drop under the field and the panel lines up with the right edge of its button. */
  function place(): void {
    const base = site.getBoundingClientRect();
    const scale = base.width / LAPTOP_SCREEN.width || 1;
    const field = search.field.getBoundingClientRect();
    for (const element of [search.vedado, search.miramar]) {
      element.style.left = `${(field.left - base.left) / scale}px`;
      element.style.top = `${(field.bottom - base.top) / scale + 8}px`;
    }
    panel.style.left = `${(button.getBoundingClientRect().right - base.left) / scale - PANEL_WIDTH}px`;
  }

  const targets: Record<PointerTarget, HTMLElement> = {
    field: search.field,
    'sug-vedado': search.vedado,
    'sug-miramar': search.miramar,
    filters: button,
    three: query('[data-mark="three"]', panel),
    backup: query('[data-mark="backup"]', panel),
    cistern: query('[data-mark="cistern"]', panel),
    apply: query('[data-tap="apply"]', site),
  };

  return { paint, place, targets };
}
