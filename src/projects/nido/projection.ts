/** The Mercator projection the two maps were drawn with; the build and the browser must agree on it. */

/** size in points of the plane both map images fill */
export const PLANE = { width: 704, height: 794 };

export interface MapView {
  west: number;
  east: number;
  north: number;
}

export const CUBA_VIEW: MapView = { west: -85.2, east: -73.8, north: 27.8 };
export const HAVANA_VIEW: MapView = { west: -82.82, east: -81.5, north: 23.6 };

/** Mercator ordinate of a latitude, in degrees. */
export const mercator = (lat: number): number =>
  (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;

export const pxPerDegree = (view: MapView): number => PLANE.width / (view.east - view.west);

/** Position of a place on the plane of `view`, from its top left corner. */
export const project = (view: MapView, lon: number, lat: number): { x: number; y: number } => ({
  x: (lon - view.west) * pxPerDegree(view),
  y: (mercator(view.north) - mercator(lat)) * pxPerDegree(view),
});
