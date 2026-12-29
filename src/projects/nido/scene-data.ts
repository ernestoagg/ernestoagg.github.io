/** What Nido.astro hands to the browser, as JSON in the dialog's `data-nido`. */

export type Box = readonly [west: number, south: number, east: number, north: number];

export interface MapData {
  /** top left corner of the close-up drawing with the good coastline, and its scale */
  west: number;
  north: number;
  pxPerDegree: number;
  vedado: Box;
  miramar: Box;
}

export interface NidoData {
  /** what gets typed in the search box, in the language of the page */
  havana: string;
  /** names of the two chosen districts, in the order they are picked */
  areas: readonly [string, string];
  twoAreas: string;
  map: MapData;
}

export function readSceneData(dialog: HTMLDialogElement): NidoData {
  const json = dialog.dataset['nido'];
  if (!json) throw new Error('Missing data-nido');
  return JSON.parse(json);
}
