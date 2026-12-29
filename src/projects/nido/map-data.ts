/** What the maps of the mock-up show: place labels, district labels and price pins. */
import areas from '../../assets/nido/areas.json';
import type { PortfolioContent } from '../../content/types';
import { project, type MapView } from './projection';
import type { Box, MapData } from './scene-data';

type Words = PortfolioContent['nido']['web'];
type LabelKind = 'large' | 'small' | 'country';
type Label = readonly [kind: LabelKind, name: string, lon: number, lat: number];

/** The inline position of a place on a map. */
export const placeStyle = (view: MapView, lon: number, lat: number): string => {
  const { x, y } = project(view, lon, lat);
  return `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px`;
};

export const cubaLabels = (w: Words): Label[] => [
  ['large', 'Miami', -80.25, 25.78],
  ['large', 'Nassau', -77.35, 25.05],
  ['small', w.places.havana, -82.38, 22.75],
  ['small', 'Santa Clara', -79.95, 22.4],
  ['small', 'Camagüey', -77.92, 21.38],
  ['small', 'Santiago de Cuba', -75.82, 20.25],
  ['country', w.places.cuba, -79.3, 21.75],
  ['small', 'Cayman Islands', -80.9, 19.45],
  ['small', 'Jamaica', -77.3, 18.2],
];

export const havanaLabels = (w: Words): Label[] => [
  ['large', w.places.havana, -82.34, 22.922],
  ['small', 'Mariel', -82.735, 22.975],
  ['small', 'Matanzas', -81.6, 23.02],
  ['small', 'San José de las Lajas', -82.14, 22.962],
  ['small', 'Güines', -82.03, 22.848],
];

/** The two chosen districts and their neighbours, whose names read the same in both languages. */
export const districtLabels = (w: Words) =>
  [
    [w.vedado.name, -82.3945, 23.132, true],
    [w.miramar.name, -82.4245, 23.1166, true],
    ['Centro Habana', -82.3645, 23.1326, false],
    ['Cerro', -82.3795, 23.1034, false],
    ['Nuevo Vedado', -82.4015, 23.1152, false],
    ['Kohly', -82.41, 23.1106, false],
    ['Almendares', -82.4195, 23.1022, false],
  ] as const;

/*
  The pins of the scene add up with its titles: 9 in Havana, 2 in Vedado, 2 in Miramar. Two that only showed
  up close are visible from the start, moved apart so they do not cover each other.
*/
const LEFT_OUT = ['23k', '80k', '37k', '44k'];
const MOVED: Record<string, [number, number]> = { '65k': [2, -2], '55k': [-21, 26] };

export const pins = areas.pins
  .filter((pin) => !LEFT_OUT.includes(pin.price))
  .map((pin) => {
    const offset = MOVED[pin.price];
    return offset ? { ...pin, nearOnly: false, offset } : pin;
  });

const box = ([west = 0, south = 0, east = 0, north = 0]: number[]): Box => [west, south, east, north];

/** What the browser needs to zoom the map in. */
export const mapData: MapData = {
  west: areas.west,
  north: areas.north,
  pxPerDegree: areas.pxPerDegree,
  vedado: box(areas.outlines.vedado.box),
  miramar: box(areas.outlines.miramar.box),
};
