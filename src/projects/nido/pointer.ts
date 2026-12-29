/** The mouse pointer of the web, which travels between fixed points and the things it clicks. */
import { query } from '../../scripts/lib/dom';
import { lerp, smoothstep } from '../../scripts/lib/math';
import { LAPTOP_SCREEN } from '../../scripts/scene/devices';
import { POINTER_ROUTE, type PointerStop, type PointerTarget } from './storyboard';

export function createPointer(site: HTMLElement, targets: Record<PointerTarget, HTMLElement>) {
  const pointer = query<SVGSVGElement>('.nw-pointer', site);

  /** a stop in points of the web: fixed, or measured on what it points at */
  function locate(stop: PointerStop): [number, number] {
    if (stop.length === 3) return [stop[1], stop[2]];
    const base = site.getBoundingClientRect();
    const target = targets[stop[1]].getBoundingClientRect();
    const scale = base.width / LAPTOP_SCREEN.width || 1;
    return [
      (target.left - base.left + target.width / 2) / scale,
      (target.top - base.top + target.height / 2) / scale,
    ];
  }

  return (s: number): void => {
    let i = 0;
    while (i < POINTER_ROUTE.length - 2 && s > POINTER_ROUTE[i + 1]![0]) i++;
    const from = POINTER_ROUTE[i]!;
    const to = POINTER_ROUTE[i + 1]!;
    const [ax, ay] = locate(from);
    const [bx, by] = locate(to);
    const t = smoothstep(s, from[0], to[0]);
    pointer.style.transform = `translate(${lerp(ax, bx, t)}px, ${lerp(ay, by, t)}px)`;
    pointer.style.opacity = (smoothstep(s, 0.75, 0.85) * (1 - smoothstep(s, 5.66, 5.74))).toFixed(3);
  };
}
