/** A critically damped spring: the position of the film, and of anything that follows it smoothly. */
import { clamp } from '../lib/math';
import { BOUNCE_W, MAX_OVERSHOOT, SETTLE_MAX_W, SETTLE_MIN_W } from './constants';

/** Stiffness to settle from `d` away at speed `v`: with 2v/d it brakes from the first instant. */
export const settleStiffness = (d: number, v: number): number =>
  d * v > 0 ? clamp((2 * v) / d, SETTLE_MIN_W, SETTLE_MAX_W) : SETTLE_MIN_W;

export class Spring {
  x = 0;
  v = 0;
  target = 0;
  w = 10;
  /** Thrown against an end: it keeps its speed until it touches it. */
  private coasting = false;

  /** Exact solution of the critically damped spring: stable for any dt. */
  step(dt: number): void {
    if (this.coasting) {
      const next = this.x + this.v * dt;
      if ((next - this.target) * this.v < 0) this.x = next;
      else {
        // the rest of this frame is already the bounce, starting right at the edge
        this.coasting = false;
        this.x = this.target;
        this.step((next - this.target) / this.v);
      }
      return;
    }
    const d = this.x - this.target;
    const t = (this.v + this.w * d) * dt;
    const e = Math.exp(-this.w * dt);
    this.x = this.target + (d + t) * e;
    this.v = (this.v - this.w * t) * e;
  }

  get atRest(): boolean {
    return !this.coasting && Math.abs(this.x - this.target) < 0.0006 && Math.abs(this.v) < 0.004;
  }

  stop(): void {
    this.coasting = false;
    this.x = this.target;
    this.v = 0;
  }

  /** Releases towards `target` without overshooting: the inherited speed never exceeds what brakes in time. */
  release(target: number, v = this.v): void {
    const d = target - this.x;
    this.coasting = false;
    this.target = target;
    this.v = d * v > 0 ? Math.sign(v) * Math.min(Math.abs(v), this.w * Math.abs(d)) : v;
  }

  /** Follows a moving target. */
  follow(target: number, w: number): void {
    this.coasting = false;
    this.target = target;
    this.w = w;
  }

  /** Reaches an end at its speed, overshoots and comes back in a single movement. */
  bump(edge: number, v: number): void {
    const s = Math.sign(v);
    const past = (this.x - edge) * s;
    this.target = edge;
    this.w = BOUNCE_W;
    this.coasting = past < 0;
    this.v = s * Math.min(Math.abs(v), Math.max(0, MAX_OVERSHOOT - Math.max(0, past)) * BOUNCE_W * Math.E);
  }
}
