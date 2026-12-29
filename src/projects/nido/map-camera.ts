/** The camera of the maps: from the whole of Cuba down to Havana, and from there into the districts. */
import { HAVANA_VIEW, CUBA_VIEW, mercator, project, pxPerDegree } from './projection';
import type { Box, MapData } from './scene-data';

/** how much of the Havana framing the whole of Cuba takes, and its corner in points of that framing */
const FAR = pxPerDegree(CUBA_VIEW) / pxPerDegree(HAVANA_VIEW);
const FAR_X = (CUBA_VIEW.west - HAVANA_VIEW.west) * pxPerDegree(HAVANA_VIEW);
const FAR_Y = (mercator(HAVANA_VIEW.north) - mercator(CUBA_VIEW.north)) * pxPerDegree(HAVANA_VIEW);
/* the fixed point between the two framings */
const PIVOT_X = (-FAR * FAR_X) / (1 - FAR);
const PIVOT_Y = (-FAR * FAR_Y) / (1 - FAR);

/** The way down from Cuba (`t` = 0) to Havana (`t` = 1): the transform of each drawing. */
export function descend(t: number) {
  // the camera advances on a geometric scale, around the fixed point
  const c = FAR ** (1 - t);
  return {
    cuba: `translate(${c * (FAR_X - PIVOT_X) + PIVOT_X}px, ${c * (FAR_Y - PIVOT_Y) + PIVOT_Y}px) scale(${c / FAR})`,
    havana: `translate(${PIVOT_X * (1 - c)}px, ${PIVOT_Y * (1 - c)}px) scale(${c})`,
  };
}

/** screen = scale * plane + (x, y), on the plane of Havana */
export interface Camera {
  scale: number;
  x: number;
  y: number;
}

/** where each device centres a framing, and the room it has for it */
interface Viewfinder {
  centre: readonly [number, number];
  width: number;
  height: number;
  /** share of the width taken by the first district and by both */
  fill: readonly [number, number];
}

export const VIEWFINDERS: Record<'web' | 'phone', Viewfinder> = {
  web: { centre: [352, 397], width: 704, height: 794, fill: [0.64, 0.8] },
  phone: { centre: [275, 370], width: 402, height: 600, fill: [0.8, 0.86] },
};

function frameBox([west, south, east, north]: Box, share: number, view: Viewfinder): Camera {
  const scale =
    Math.min(
      (view.width * share) / (east - west),
      (view.height * 0.55) / (mercator(north) - mercator(south)),
    ) / pxPerDegree(HAVANA_VIEW);
  const x = project(HAVANA_VIEW, (west + east) / 2, north).x;
  const middle = (mercator(north) + mercator(south)) / 2;
  const y = (mercator(HAVANA_VIEW.north) - middle) * pxPerDegree(HAVANA_VIEW);
  return { scale, x: view.centre[0] - scale * x, y: view.centre[1] - scale * y };
}

const union = (a: Box, b: Box): Box => [
  Math.min(a[0], b[0]),
  Math.min(a[1], b[1]),
  Math.max(a[2], b[2]),
  Math.max(a[3], b[3]),
];

/**
 * The zoom in: first to Vedado (`z1`), then out to Vedado and Miramar (`z2`). It advances on a geometric
 * scale, with a fixed point between framings.
 */
export function zoomCamera(map: MapData, view: Viewfinder, z1: number, z2: number): Camera {
  const first = frameBox(map.vedado, view.fill[0], view);
  if (!z2) {
    const scale = first.scale ** z1;
    const t = (scale - 1) / (first.scale - 1);
    return { scale, x: first.x * t, y: first.y * t };
  }
  const both = frameBox(union(map.vedado, map.miramar), view.fill[1], view);
  const scale = first.scale * (both.scale / first.scale) ** z2;
  const t = (scale - first.scale) / (both.scale - first.scale);
  return { scale, x: first.x + (both.x - first.x) * t, y: first.y + (both.y - first.y) * t };
}
