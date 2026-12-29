/** The price pins: they land with the map, and leave as districts and filters rule them out. */
import { lerp, smoothstep } from '../../scripts/lib/math';
import type { Camera } from './map-camera';
import { findPlaces, movePlace, type Place } from './map-places';
import type { FilterTimings } from './storyboard';

export interface PinMoment {
  s: number;
  /** when the map started coming down */
  start: number;
  /** progress of the first zoom */
  zoom: number;
  camera: Camera;
  still: boolean;
}

function paintPin(pin: Place, i: number, timings: FilterTimings, moment: PinMoment): void {
  const { s, start, zoom, camera, still } = moment;
  const { district, nearOnly, matches, offset = '' } = pin.element.dataset;
  const [dx = 0, dy = 0] = offset.split(',').map(Number);
  const landed =
    nearOnly === undefined
      ? smoothstep(s, start + 0.27 + i * 0.015, start + 0.35 + i * 0.015)
      : smoothstep(zoom, 0.55, 0.9);

  // with one district the others leave, and with the second its own come back
  const [first, second] = timings.chips;
  const v1 = smoothstep(s, first, first + 0.06);
  const v2 = smoothstep(s, second, second + 0.06);
  const inZone = district === 'vedado' ? 1 : district === 'miramar' ? 1 - v1 * (1 - v2) : 1 - v1;
  const filtered = smoothstep(s, timings.applied, timings.applied + 0.1);
  const stays = inZone * (matches === undefined ? 1 - filtered : 1);

  pin.element.style.opacity = (landed * stays).toFixed(3);
  const scale = still ? 1 : lerp(0.6, 1, landed);
  movePlace(
    pin,
    camera,
    ` translate(${dx * (1 - zoom)}px, ${dy * (1 - zoom)}px) translate(-50%, -50%) scale(${scale})`,
  );
}

export function createPins(root: HTMLElement, timings: FilterTimings) {
  const pins = findPlaces('[data-pin]', root);
  return (moment: PinMoment): void => pins.forEach((pin, i) => paintPin(pin, i, timings, moment));
}
