/** Speed of a hand over its last 100 ms (frames per second). */
export class PointerTrail {
  private points: [number, number][] = [];

  add(x: number, t: number): void {
    this.points.push([x, t]);
    while (this.points.length > 2 && t - this.points[0]![1] > 100) this.points.shift();
  }

  velocity(now: number): number {
    const a = this.points[0];
    const b = this.points.at(-1);
    if (!a || !b || now - b[1] > 80 || b[1] - a[1] < 8) return 0;
    return ((b[0] - a[0]) / (b[1] - a[1])) * 1000;
  }

  clear(): void {
    this.points = [];
  }
}
