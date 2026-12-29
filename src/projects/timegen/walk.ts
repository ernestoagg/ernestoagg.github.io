/** Moves the blue dot along the route on the map, at a constant speed. */
import { lerp, progress } from '../../scripts/lib/math';

export function createWalk(dot: HTMLElement, route: [number, number][]): (t: number) => void {
  /** distance walked at each vertex */
  const length = [0];
  for (let i = 1; i < route.length; i++)
    length.push(
      length[i - 1]! + Math.hypot(route[i]![0] - route[i - 1]![0], route[i]![1] - route[i - 1]![1]),
    );

  return (t) => {
    const d = t * length[length.length - 1]!;
    let i = 1;
    while (i < route.length - 1 && length[i]! < d) i++;
    const u = progress(d, length[i - 1]!, length[i]!);
    const [x0, y0] = route[i - 1]!;
    const [x1, y1] = route[i]!;
    dot.style.transform = `translate(${lerp(x0, x1, u)}px, ${lerp(y0, y1, u)}px)`;
  };
}
