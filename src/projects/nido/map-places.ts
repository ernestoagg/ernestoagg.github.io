/** Labels and pins keep their size while the camera zooms: they only move. */
import { queryAll } from '../../scripts/lib/dom';
import type { Camera } from './map-camera';

export interface Place {
  element: HTMLElement;
  x: number;
  y: number;
}

export const findPlaces = (selector: string, root: HTMLElement): Place[] =>
  queryAll(selector, root).map((element) => ({
    element,
    x: parseFloat(element.style.left),
    y: parseFloat(element.style.top),
  }));

export function movePlace({ element, x, y }: Place, camera: Camera, extra = ''): void {
  const dx = camera.scale * x + camera.x - x;
  const dy = camera.scale * y + camera.y - y;
  element.style.transform = `translate(${dx}px, ${dy}px)${extra}`;
}
