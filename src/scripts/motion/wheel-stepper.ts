/** Mouse wheel, vertical trackpad and reduced motion: one frame per gesture. */
import { clamp } from '../lib/math';

/**
 * A wheel or trackpad gesture (inertia included) moves at most one frame. Another one starts after a pause,
 * with a new mouse notch, or if the hand speeds up again.
 */
export class WheelStepper {
  private anchor = 0;
  private sum = 0;
  private previous = -Infinity;
  private start = 0;
  private average = 0;
  private last = 0;
  /** The last event started a gesture... */
  isNew = false;
  /** ...on this frame. */
  get from(): number {
    return this.anchor;
  }

  /** Feeds a delta in px and returns the target position, given the frame `pitch` in px. */
  move(delta: number, now: number, from: number, pitch: number, end: number): number {
    const gap = now - this.previous;
    const force = Math.abs(delta);
    const isNew =
      gap > 160 ||
      delta * this.sum < 0 ||
      (gap > 45 && force >= 80 && force >= Math.abs(this.last)) ||
      (now - this.start > 350 && force > 24 && force > this.average * 3);
    this.isNew = isNew;
    if (isNew) {
      this.anchor = Math.round(from);
      this.sum = 0;
      this.start = now;
      this.average = force;
    }
    this.previous = now;
    this.last = delta;
    this.average += (force - this.average) * 0.3;
    this.sum += delta;
    return clamp(this.anchor + clamp(this.sum / pitch, -1, 1), 0, end);
  }

  /** Where to settle on stopping: showing intent is enough to move to the next frame. */
  settle(target: number, end: number): number {
    const i = Math.abs(this.sum) >= 40 ? this.anchor + Math.sign(this.sum) : Math.round(target);
    return clamp(i, 0, end);
  }
}
