/** Groups wheel events into gestures and fixes the axis of each one when it starts. */

/** A wheel event already in pixels. */
export interface WheelSample {
  dx: number;
  dy: number;
  t: number;
  /** a mouse wheel notch, not fingers on a trackpad */
  notch: boolean;
}

/** pixels needed to decide the axis */
const AXIS_THRESHOLD = 7;

export class WheelGesture {
  axis: 'x' | 'y' | undefined;
  /** The horizontal gesture was already settled: what is left of its inertia does not count. */
  private done = false;
  private queue: WheelSample[] = [];
  private previous = -Infinity;
  private average = 0;
  private direction = 0;
  /** pace of the tail (px/ms): the current one, the lowest, and how many events in a row beat it */
  private pace = 0;
  private floor = Infinity;
  private rising = 0;

  /** Returns the events to act on; none while there is no axis yet or for an already settled tail. */
  read(sample: WheelSample): WheelSample[] {
    const { dx, dy, t, notch } = sample;
    const gap = t - this.previous;
    const x = Math.abs(dx);
    const y = Math.abs(dy);
    // inertia only decays: if something speeds up again, it is the hand
    const surges = (f: number): boolean =>
      (f >= 12 && f > this.average * 2.5) || (gap > 60 && f >= 4 && f > this.average);
    // by time and not by jump: an event that merges two does not look like an acceleration
    const pace = Math.max(x, y) / Math.max(8, Math.min(50, gap));
    this.rising = this.done && pace > this.floor * 1.7 + 0.2 ? this.rising + 1 : 0;
    const isNew =
      notch ||
      gap > 160 ||
      (this.axis === 'y' && x > 3 * y && surges(x)) ||
      (this.done &&
        ((dx * this.direction < 0 && x >= 3) || this.rising >= 3 || surges(x) || (y > 3 * x && surges(y))));
    this.previous = t;
    const f = Math.max(x, y);
    this.average = isNew ? f : this.average + (f - this.average) * 0.3;
    if (isNew) {
      this.axis = undefined;
      this.done = false;
      this.queue = [];
    }
    if (this.done) {
      this.pace += (pace - this.pace) * 0.3;
      this.floor = Math.min(this.floor, this.pace);
      return [];
    }
    this.pace = pace;
    if (x >= 2) this.direction = Math.sign(dx);
    return this.axis ? [sample] : this.decideAxis(sample);
  }

  /** Holds the first events back until there is enough movement to choose an axis. */
  private decideAxis(sample: WheelSample): WheelSample[] {
    this.queue.push(sample);
    const ax = this.queue.reduce((sum, s) => sum + Math.abs(s.dx), 0);
    const ay = this.queue.reduce((sum, s) => sum + Math.abs(s.dy), 0);
    if (ax + ay < AXIS_THRESHOLD) return [];
    this.axis = ax >= ay ? 'x' : 'y';
    return this.queue.splice(0);
  }

  /** Ignores the rest of the current gesture. */
  drop(): void {
    this.done = true;
    this.floor = this.pace;
    this.rising = 0;
  }
}
