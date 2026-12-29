/** The two maps (web and phone): each follows the camera with its own timings. */
import { query, queryAll } from '../../scripts/lib/dom';
import { progress, smoothstep } from '../../scripts/lib/math';
import { descend, VIEWFINDERS, zoomCamera, type Camera } from './map-camera';
import { createPins } from './map-pins';
import { findPlaces, movePlace } from './map-places';
import { HAVANA_VIEW, pxPerDegree, project } from './projection';
import type { MapData } from './scene-data';
import { PHONE, WEB, type FilterTimings } from './storyboard';

/** The close-up drawing with the good coastline, and the district outlines that draw themselves on it. */
function createDistricts(root: HTMLElement, data: MapData, timings: FilterTimings, stroke: number) {
  const drawing = query('.nd-districts', root);
  const outlines = query<SVGGElement>('[data-outlines]', root);
  const districts = (['vedado', 'miramar'] as const).map((name) => ({
    line: query<SVGPathElement>(`[data-line="${name}"]`, root),
    fill: query<SVGPathElement>(`[data-fill="${name}"]`, root),
    drawn: name === 'vedado' ? timings.outlineVedado : timings.outlineMiramar,
    filled: name === 'vedado' ? timings.fillVedado : timings.fillMiramar,
  }));
  const credits = queryAll('[data-attribution]', root);
  const corner = project(HAVANA_VIEW, data.west, data.north);

  return (s: number, zoom: number, { scale, x, y }: Camera, still: boolean): void => {
    const k = (scale * pxPerDegree(HAVANA_VIEW)) / data.pxPerDegree;
    const tx = scale * corner.x + x;
    const ty = scale * corner.y + y;
    // it comes in while the camera comes down
    const shown = smoothstep(zoom, 0.36, 0.62);
    drawing.style.opacity = shown.toFixed(3);
    drawing.style.visibility = shown ? '' : 'hidden';
    drawing.style.transform = `translate(${tx}px, ${ty}px) scale(${k})`;
    outlines.setAttribute('transform', `matrix(${k} 0 0 ${k} ${tx} ${ty})`);
    for (const { line, fill, drawn, filled } of districts) {
      const trace = smoothstep(s, ...drawn);
      line.style.opacity = still ? trace.toFixed(3) : trace ? '1' : '0';
      line.style.strokeDashoffset = still ? '0' : (1 - trace).toFixed(4);
      line.style.strokeWidth = String(stroke / k);
      fill.style.opacity = (0.08 * smoothstep(s, ...filled)).toFixed(4);
    }
    // the second credit goes with the close-up drawing
    credits.forEach((el, i) => (el.style.display = (i === 1) === shown > 0.5 ? 'inline' : 'none'));
  };
}

/** The two drawings the camera comes down through, with their labels. */
function createDrawings(root: HTMLElement) {
  const cuba = query('[data-layer="cuba"]', root);
  const havana = query('[data-layer="havana"]', root);
  const cubaLabels = queryAll('.nd-place', cuba);
  const nearLabels = findPlaces('.nd-place.near', root);
  const districtNames = findPlaces('.nd-district', root);

  return (t: number, zoom: number, camera: Camera): void => {
    const way = descend(t);
    cuba.style.transform = way.cuba;
    havana.style.transform = zoom
      ? `translate(${camera.x}px, ${camera.y}px) scale(${camera.scale})`
      : way.havana;
    havana.style.opacity = (smoothstep(t, 0.4, 0.8) * (1 - smoothstep(zoom, 0.66, 0.82))).toFixed(3);
    cuba.style.visibility = t === 1 ? 'hidden' : '';
    for (const label of cubaLabels) label.style.opacity = (1 - smoothstep(t, 0.25, 0.6)).toFixed(3);
    for (const place of nearLabels) {
      place.element.style.opacity = (smoothstep(t, 0.62, 0.9) * (1 - smoothstep(zoom, 0.12, 0.4))).toFixed(3);
      movePlace(place, camera);
    }
    for (const place of districtNames) {
      place.element.style.opacity = smoothstep(zoom, 0.55, 0.85).toFixed(3);
      movePlace(place, camera);
    }
  };
}

function createMap(root: HTMLElement, data: MapData, device: 'web' | 'phone') {
  const timings = device === 'web' ? WEB : PHONE;
  const plane = query('.nd-plane', root);
  const drawings = createDrawings(root);
  const districts = createDistricts(root, data, timings, device === 'web' ? 4 : 3.4);
  const pins = createPins(root, timings);
  const picked = query('.nd-picked', root);

  return (s: number, start: number, still: boolean): void => {
    const t = still ? 1 : smoothstep(s, start, start + 0.32);
    const u1 = smoothstep(s, ...timings.zoomVedado);
    const u2 = smoothstep(s, ...timings.zoomBoth);
    // with reduced motion there is no travel: it fades out, jumps and fades back in
    const z1 = still ? Math.round(u1) : u1;
    const z2 = still ? Math.round(u2) : u2;
    plane.style.opacity = still ? (Math.abs(2 * u1 - 1) * Math.abs(2 * u2 - 1)).toFixed(3) : '';
    const camera = zoomCamera(data, VIEWFINDERS[device], z1, z2);
    drawings(t, z1, camera);
    districts(s, z1, camera, still);
    pins({ s, start, zoom: z1, camera, still });
    picked.style.opacity = progress(s, ...timings.picked).toFixed(3);
  };
}

export function createMaps(dialog: HTMLDialogElement, data: MapData) {
  const web = createMap(query('[data-web-view="results"]', dialog), data, 'web');
  const phone = createMap(query('[data-phone-view="map"]', dialog), data, 'phone');
  return (s: number, start: number, still: boolean): void => {
    web(s, start, still);
    phone(s, start, still);
  };
}
