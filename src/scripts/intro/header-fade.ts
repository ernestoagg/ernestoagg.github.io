/** Over the intro, the header fades while the edge of the film passes behind it. */
import { zoomInto, type Layout } from '../film/camera';
import { smoothstep } from '../lib/math';

/** the upper edge of the film (perforations with their glow and edge numbers), in mm above its axis */
const EDGE_TOP_MM = 34.2;
const EDGE_BOTTOM_MM = 27.7;
/** px of air between that edge and the header at which the latter is fully visible */
const CLEARANCE = 24;

export function fadeHeader(nav: HTMLElement, layout: Layout, w: number, h: number, zoom: number): void {
  const camera = zoomInto(layout, w, h, zoom);
  const box = nav.getBoundingClientRect();
  const air = Math.max(
    camera.cy - EDGE_TOP_MM * camera.mm - (box.bottom - 6),
    box.top + 6 - (camera.cy - EDGE_BOTTOM_MM * camera.mm),
  );
  nav.style.setProperty('--header-opacity', String(smoothstep(air, 0, CLEARANCE)));
}
