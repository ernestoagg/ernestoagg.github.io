/** When each thing of the Nido scene happens, in screens of scroll. */
import type { CaptionTiming } from '../../scripts/scene/scroll-scene';

export const CAPTIONS: readonly CaptionTiming[] = [
  [0.9, 1.1, 1.5, 1.66],
  [1.76, 1.96, 2.3, 2.44],
  [2.44, 2.62, 4.02, 4.16],
  [4.2, 4.38, 5.36, 5.48],
  [5.74, 5.94, 6.38, 6.52],
  [6.8, 7.0, 7.22, 7.34],
];
export const FINAL = [7.38, 7.68] as const;

/** the web goes from the home page to the results, and from them to the listing */
export const RESULTS_AT = 1.62;
export const LISTING_AT = 5.64;
/** when the map starts coming down from the whole of Cuba: on the laptop and on the phone */
export const WIDE_MAP_AT = 1.8;
export const NARROW_MAP_AT = 2.02;
/** from here on the phone's list comes out already filtered: the map is covering it */
export const PHONE_FILTERED_AT = 5.65;

/** Choosing districts and filtering. */
export interface FilterTimings {
  /** each district becomes a tag in the search box */
  chips: readonly [vedado: number, miramar: number];
  zoomVedado: readonly [number, number];
  outlineVedado: readonly [number, number];
  fillVedado: readonly [number, number];
  zoomBoth: readonly [number, number];
  outlineMiramar: readonly [number, number];
  fillMiramar: readonly [number, number];
  panel: readonly [openFrom: number, openTo: number, closeFrom: number, closeTo: number];
  /** the three filters being checked */
  checks: readonly [number, number, number];
  apply: number;
  /** when the listings that do not pass leave */
  applied: number;
  /** the pin of the chosen listing lights up */
  picked: readonly [number, number];
}

export const WEB: FilterTimings = {
  chips: [2.73, 3.69],
  zoomVedado: [2.74, 3.04],
  outlineVedado: [2.94, 3.3],
  fillVedado: [3.24, 3.36],
  zoomBoth: [3.7, 3.9],
  outlineMiramar: [3.8, 4.04],
  fillMiramar: [4.0, 4.1],
  panel: [4.3, 4.42, 5.08, 5.18],
  checks: [4.52, 4.7, 4.88],
  apply: 5.06,
  applied: 5.1,
  picked: [5.46, 5.52],
};

export const PHONE: FilterTimings = {
  chips: [2.86, 3.68],
  zoomVedado: [2.88, 3.18],
  outlineVedado: [3.08, 3.38],
  fillVedado: [3.32, 3.42],
  zoomBoth: [3.7, 3.9],
  outlineMiramar: [4.02, 4.2],
  fillMiramar: [4.16, 4.26],
  panel: [4.38, 4.54, 5.2, 5.34],
  checks: [4.66, 4.82, 4.98],
  apply: 5.16,
  applied: 5.24,
  picked: [5.62, 5.68],
};

/** the finger: on what (its `data-tap`) and when */
export const WEB_TAPS = [
  ['field', 2.42],
  ['sug-vedado', 2.67],
  ['sug-miramar', 3.63],
  ['filters', 4.24],
  ['three', 4.47],
  ['backup', 4.65],
  ['cistern', 4.83],
  ['apply', 5.0],
  ['card', 5.54],
] as const;

export const PHONE_TAPS = [
  ['field', 2.4],
  ['sug-vedado', 2.77],
  ['sug-miramar', 3.6],
  ['outside', 3.93],
  ['filters', 4.31],
  ['three', 4.61],
  ['backup', 4.77],
  ['cistern', 4.93],
  ['apply', 5.1],
  ['pin', 5.54],
  ['preview', 5.9],
  ['back', 6.6],
] as const;

export type PointerTarget =
  'field' | 'sug-vedado' | 'sug-miramar' | 'filters' | 'three' | 'backup' | 'cistern' | 'apply';

/** the mouse pointer over the 1440 x 900 web: [scroll, x, y] or [scroll, what it points at] */
export type PointerStop = readonly [number, number, number] | readonly [number, PointerTarget];

export const POINTER_ROUTE: readonly PointerStop[] = [
  [0.75, 1010, 540],
  [0.92, 560, 775],
  [1.27, 560, 775],
  [1.37, 430, 604],
  [1.43, 430, 604],
  [1.52, 1105, 776],
  [1.74, 1105, 776],
  [1.98, 640, 470],
  [2.2, 700, 430],
  [2.4, 'field'],
  [2.6, 'field'],
  [2.67, 'sug-vedado'],
  [3.4, 'sug-vedado'],
  [3.48, 'field'],
  [3.56, 'field'],
  [3.62, 'sug-miramar'],
  [4.08, 'sug-miramar'],
  [4.22, 'filters'],
  [4.32, 'filters'],
  [4.46, 'three'],
  [4.54, 'three'],
  [4.64, 'backup'],
  [4.72, 'backup'],
  [4.82, 'cistern'],
  [4.9, 'cistern'],
  [5.0, 'apply'],
  [5.16, 'apply'],
  [5.46, 190, 300],
  [6, 190, 300],
];

/** slot each web card takes (-1: gone): Havana, Vedado, both districts and filtered */
export const CARD_SLOTS = [
  [0, 1, 2, 3, 4],
  [0, -1, -1, -1, 1],
  [0, 1, -1, 2, 3],
  [0, -1, -1, 1, -1],
] as const;
