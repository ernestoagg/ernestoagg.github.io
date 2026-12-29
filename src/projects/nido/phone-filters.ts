/** The same choices on the phone: the districts, the filters sheet and the list, already filtered. */
import { query, queryAll, setLayer } from '../../scripts/lib/dom';
import { smoothstep } from '../../scripts/lib/math';
import { createFilterMarks } from './filter-marks';
import { createPhoneSearch } from './phone-search';
import type { NidoData } from './scene-data';
import { PHONE, PHONE_FILTERED_AT, PHONE_TAPS } from './storyboard';
import { createTaps } from './taps';

function createFilteredList(view: HTMLElement, { havana, twoAreas }: NidoData) {
  const summary = query('[data-summary]', view);
  const button = query('[data-filters]', view);
  const [all, few] = queryAll('.np-count > span', view);

  return (s: number): void => {
    const filtered = s >= PHONE_FILTERED_AT;
    view.classList.toggle('is-filtered', filtered);
    summary.textContent = filtered ? twoAreas : havana;
    button.classList.toggle('is-active', filtered);
    if (all) all.style.opacity = filtered ? '0' : '1';
    if (few) few.style.opacity = filtered ? '1' : '0';
  };
}

export function createPhoneFilters(dialog: HTMLDialogElement, data: NidoData) {
  const phone = query('.nd-phone', dialog);
  const map = query('[data-phone-view="map"]', phone);
  const search = createPhoneSearch(map, data);
  const list = createFilteredList(query('[data-phone-view="results"]', phone), data);
  const taps = createTaps(phone, PHONE_TAPS);
  const scrim = query('.np-scrim', map);
  const sheet = query('.np-sheet', map);
  const marks = createFilterMarks(sheet);
  const button = query('.np-filter-button', map);

  return (s: number, still: boolean): void => {
    search(s);
    const [from, to, outFrom, outTo] = PHONE.panel;
    const up = smoothstep(s, from, to) * (1 - smoothstep(s, outFrom, outTo));
    scrim.style.opacity = up.toFixed(3);
    setLayer(sheet, still ? up : up > 0 ? 1 : 0, still ? '' : `translateY(${(1 - up) * 105}%)`);
    marks(s, PHONE.checks);
    button.classList.toggle('is-active', s >= PHONE.apply);
    taps(s);
    list(s);
  };
}
