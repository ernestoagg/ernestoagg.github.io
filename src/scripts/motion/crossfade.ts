/** Reduced motion: instead of travelling, the lamp fades out, the film jumps and the lamp fades back. */

/** seconds going to black and coming back */
const OUT = 0.13;
const IN = 0.18;
const TOTAL = 0.31;

export class Crossfade {
  private t: number;

  /** `brightness` is the current one, so that a fade in progress is taken over from where it is. */
  constructor(
    readonly to: number,
    brightness: number | undefined,
  ) {
    this.t = brightness === undefined ? 0 : Math.max(0, OUT * (1 - brightness));
  }

  step(dt: number): { brightness: number; jump: boolean; done: boolean } {
    this.t += dt;
    return {
      brightness: this.t < OUT ? 1 - this.t / OUT : Math.min(1, (this.t - OUT) / IN),
      jump: this.t >= OUT,
      done: this.t >= TOTAL,
    };
  }
}
