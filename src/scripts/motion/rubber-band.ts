/** Resistance at both ends of the strip, and the soft speed limit. */
import { clamp } from '../lib/math';
import { MAX_SPEED, RUBBER, RUBBER_REACH } from './constants';

/** Soft compression of a speed: it never exceeds MAX_SPEED. */
export const compressSpeed = (v: number): number => MAX_SPEED * Math.tanh(v / MAX_SPEED);

/** Where a target that leaves the strip (0..end) is shown. */
export function rubberBand(x: number, end: number): number {
  const edge = clamp(x, 0, end);
  const d = Math.abs(x - edge);
  return edge + Math.sign(x - edge) * (1 - 1 / ((RUBBER * d) / RUBBER_REACH + 1)) * RUBBER_REACH;
}

/** The inverse: where to pull from so that it is shown at `y`. */
export function undoRubberBand(y: number, end: number): number {
  const edge = clamp(y, 0, end);
  const d = Math.min(Math.abs(y - edge), RUBBER_REACH * 0.6);
  return edge + Math.sign(y - edge) * (RUBBER_REACH / RUBBER) * (1 / (1 - d / RUBBER_REACH) - 1);
}
