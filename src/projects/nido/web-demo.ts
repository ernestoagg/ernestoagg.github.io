/** What happens on the laptop screen: home, results with their map, and the listing. */
import { query, queryAll, setLayer } from '../../scripts/lib/dom';
import { smoothstep } from '../../scripts/lib/math';
import { createFlyingCard } from './flying-card';
import { createPointer } from './pointer';
import { LISTING_AT, RESULTS_AT } from './storyboard';
import { createWebFilters } from './web-filters';

/** Three views under one header, which swaps its menu for the search bar. */
function createPages(site: HTMLElement) {
  const home = query('[data-web-view="home"]', site);
  const results = query('[data-web-view="results"]', site);
  const listing = query('[data-web-view="listing"]', site);
  const menu = queryAll('[data-header="menu"]', site);
  const searchBar = query('[data-header="search"]', site);
  const rule = query('.nw-rule', site);

  return (s: number): void => {
    const onResults = s >= RESULTS_AT && s < LISTING_AT;
    setLayer(home, s < RESULTS_AT ? 1 : 0);
    setLayer(results, onResults ? 1 : 0);
    setLayer(listing, s >= LISTING_AT ? 1 : 0);
    for (const element of menu) element.style.visibility = onResults ? 'hidden' : '';
    searchBar.style.visibility = onResults ? '' : 'hidden';
    rule.style.opacity = s < RESULTS_AT ? '0' : '1';
  };
}

/** As on the web: grey blocks in the shape of the page, and the content showing up over them. */
function createLoading(site: HTMLElement) {
  const skeletons = queryAll('.nw-skeleton', site);
  const contents = queryAll('.nw-content', site);
  const map = query('.nw-map-skeleton', site);
  const bones = queryAll('.nw-bone', site);
  const fadeOut = (s: number, from: number, to: number): string => (1 - smoothstep(s, from, to)).toFixed(3);

  return (s: number): void => {
    skeletons.forEach((el, i) => (el.style.opacity = fadeOut(s, 1.67 + i * 0.025, 1.76 + i * 0.025)));
    contents.forEach(
      (el, i) => (el.style.opacity = smoothstep(s, 1.66 + i * 0.025, 1.74 + i * 0.025).toFixed(3)),
    );
    map.style.opacity = fadeOut(s, 1.68, 1.78);
    bones.forEach((el, i) => (el.style.opacity = fadeOut(s, 5.76 + i * 0.02, 5.86 + i * 0.02)));
  };
}

export function createWebDemo(dialog: HTMLDialogElement, areas: readonly [string, string]) {
  const site = query('.nw-site', dialog);
  const pages = createPages(site);
  const loading = createLoading(site);
  const filters = createWebFilters(site, areas);
  const fly = createFlyingCard(site);
  const pointer = createPointer(site, filters.targets);
  const outline = query('.nw-outline', site);

  return (s: number, still: boolean): void => {
    if (s > 2.2 && s < 5.7) filters.place();
    pages(s);
    loading(s);
    filters.paint(s, still);
    const flight = smoothstep(s, LISTING_AT, 5.82);
    fly(still ? 1 : flight);
    pointer(s);
    outline.style.opacity = smoothstep(s, 5.44, 5.5).toFixed(3);
  };
}
