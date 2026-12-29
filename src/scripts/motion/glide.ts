/** Horizontal gesture: it does not place the film, it moves a target (in frames) that the film follows. */
import { clamp } from '../lib/math';
import { FREE_TRAVEL, GAIN, INTENT, SETTLE_MAX_W, TRAVEL_LEAK, TRAVEL_LIMIT } from './constants';
import { PointerTrail } from './pointer-trail';
import { compressSpeed } from './rubber-band';

export class Glide {
  target = 0;
  direction = 0;
  /** speed of the gesture, already compressed, unsigned */
  speed = 0;
  private anchor = 0;
  private travel = 0;
  private spent = 0;
  private hand = 0;
  private peak = 0;
  private previous = 0;
  private startedAt = 0;
  private slowingSince = 0;
  private speeds: [number, number][] = [];
  private trail = new PointerTrail();

  start(target: number, anchor: number, t: number): void {
    this.target = target;
    this.anchor = anchor;
    this.direction = 0;
    this.previous = t - 1000 / 60;
    this.restart(t);
  }

  private restart(t: number): void {
    this.travel = this.spent = this.hand = this.peak = this.speed = 0;
    this.startedAt = this.slowingSince = t;
    this.speeds = [];
    this.trail.clear();
    this.trail.add(0, t);
  }

  /** The hand moved `d` frames. Everything is computed over time: the same at 60 Hz and at 120 Hz. */
  move(d: number, t: number, end: number): void {
    const dt = clamp(t - this.previous, 8, 50) / 1000;
    this.previous = t;
    const s = Math.sign(d);
    if (s && this.direction && s !== this.direction) {
      // turning around without lifting counts as starting over
      this.anchor = clamp(s > 0 ? Math.floor(this.target + 0.001) : Math.ceil(this.target - 0.001), 0, end);
      this.restart(t);
    }
    if (s) this.direction = s;
    this.advance(d, dt, end);
    this.measure(d, t);
  }

  /** Moves the target, shortening each step as the gesture spends its travel. */
  private advance(d: number, dt: number, end: number): void {
    const step = compressSpeed((GAIN * d) / dt) * dt;
    this.spent = Math.max(0, this.spent - TRAVEL_LEAK * dt) + Math.abs(step);
    const part = step * Math.exp(-Math.max(0, this.spent - FREE_TRAVEL) / (TRAVEL_LIMIT - FREE_TRAVEL));
    this.target = clamp(this.target + part, -1, end + 1);
    this.travel += part;
  }

  /** Tracks the speed of the hand and since when it has really been slowing down. */
  private measure(d: number, t: number): void {
    this.hand += d;
    this.trail.add(this.hand, t);
    const v = this.trail.velocity(t);
    this.speed = Math.abs(compressSpeed(GAIN * v));
    // with less than 40 ms of gesture the speed cannot be trusted yet
    if (t - this.startedAt >= 40) this.peak = Math.max(this.peak, this.speed);
    // it really decays if it is clearly below that of 50 ms ago, and never while turning around
    while (this.speeds.length > 1 && this.speeds[1]![0] <= t - 50) this.speeds.shift();
    const then = this.speeds[0];
    if (
      !then ||
      then[0] > t - 50 ||
      d * v <= 0 ||
      v * then[1] <= 0 ||
      Math.abs(v) >= Math.abs(then[1]) * 0.93
    )
      this.slowingSince = t;
    this.speeds.push([t, v]);
  }

  /** Is this already inertia? A slow stroll of the finger never becomes it. */
  isCoasting(t: number): boolean {
    return t - this.slowingSince >= 60 && this.peak >= 0.9 && this.speed < this.peak * 0.8;
  }

  /** The frame the film (at `x`, going at `v`) is already heading to: never backwards. */
  destination(x: number, v: number, end: number): number {
    const s = Math.sign(this.travel);
    if (Math.abs(this.travel) < INTENT) return clamp(this.anchor, 0, end);
    const reach = s * Math.max(s * (this.target - s * 0.1), s * (x + v / SETTLE_MAX_W));
    const i =
      s > 0 ? Math.max(Math.ceil(reach), this.anchor + 1) : Math.min(Math.floor(reach), this.anchor - 1);
    return clamp(i, 0, end);
  }
}
