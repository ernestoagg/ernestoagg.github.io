/** The 70 mm strip: where the film is, the render loop (only while something changes) and what is painted. */
import { FRAME_H_MM, FRAME_W_MM, PITCH_MM, type Layout } from '../film/camera';
import type { Film } from '../film/film';
import type { Intro } from '../intro/intro';
import { clamp, smoothstep } from '../lib/math';
import { BOUNCE_W, DRIVE_W, ENTRY_W, NUDGE_SPEED } from '../motion/constants';
import { Crossfade } from '../motion/crossfade';
import { Spring } from '../motion/spring';
import type { Openings } from '../scene/openings';
import { DeferredSettle } from './deferred-settle';
import type { StripElements } from './elements';
import { createLabel, type Label } from './label';

/** what the hand is doing on the strip: nothing, pulling the intro, or pressing / dragging the film */
export type Hand = 'off' | 'pulling' | 'pressing' | 'dragging';

/** seconds the lamp takes to warm up */
const WARM_UP = 0.9;
/** the entrance starts this many frames before the title */
const ENTRY_FROM = -1.7;
/** half height of the film, in mm: the label goes below it */
const HALF_FILM_MM = 35;

export interface StripOptions {
  elements: StripElements;
  film: Film;
  intro: Intro;
  openings: Openings;
  reducedMotion: MediaQueryList;
}

export class Strip {
  hand: Hand = 'off';
  readonly settle = new DeferredSettle(() => this.wake());
  /** runs once per frame, after the intro has moved */
  beforeArrival = (): void => {};
  private readonly film = new Spring();
  private readonly label: Label;
  private layout: Layout = { mm: 1, cy: 0, gap: 0 };
  private width = 0;
  private height = 0;
  private request = 0;
  private previous = 0;
  /** seconds since the lamp was switched on; Infinity = warm */
  private warming = Infinity;
  private crossfade: Crossfade | undefined;
  private brightness = 1;
  /** what to do on reaching a frame we are travelling to */
  private arrival: { frame: number; run: () => void } | undefined;

  constructor(private readonly o: StripOptions) {
    this.label = createLabel(o.elements, o.openings);
  }

  /* --- reading --- */

  get end(): number {
    return this.o.elements.frames.length - 1;
  }

  /** position, speed and target of the film, in frames */
  get motion(): Readonly<Pick<Spring, 'x' | 'v' | 'target'>> {
    return this.film;
  }

  get viewSize(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }

  /** px between two frames */
  get pitch(): number {
    return PITCH_MM * this.layout.mm;
  }

  clampFrame(i: number): number {
    return clamp(i, 0, this.end);
  }

  /** the frame the film is heading to */
  target(): number {
    return Math.round(this.crossfade?.to ?? this.film.target);
  }

  isCentred(i: number): boolean {
    return Math.abs(this.film.x - i) < 0.1 && this.target() === i;
  }

  /** the end of the strip in direction `s` */
  edge(s: number): number {
    return s > 0 ? this.end : 0;
  }

  /* --- moving --- */

  /** Takes the film to frame `i`: with the spring or, with reduced motion, by crossfade. */
  goTo(i: number, v?: number, stiffness = DRIVE_W): void {
    this.settle.cancel();
    const to = this.clampFrame(i);
    if (to !== this.arrival?.frame) this.cancelArrival();
    this.film.w = stiffness;
    if (this.o.reducedMotion.matches) {
      if (to === (this.crossfade?.to ?? this.film.x)) return;
      this.crossfade = new Crossfade(to, this.crossfade ? this.brightness : undefined);
      this.film.target = to;
    } else this.film.release(to, v);
    this.wake();
  }

  /** Travels to frame `i` and, on getting there, runs `run`. */
  goToThen(i: number, run: () => void): void {
    this.arrival = { frame: i, run };
    this.goTo(i);
    this.checkArrival();
  }

  cancelArrival(): void {
    this.arrival = undefined;
  }

  /** Puts the strip on frame `i` at once. */
  jumpTo(i: number): void {
    this.settle.cancel();
    this.cancelArrival();
    this.crossfade = undefined;
    this.brightness = 1;
    this.place(i);
    this.paint();
  }

  place(i: number): void {
    this.film.x = this.film.target = i;
    this.film.stop();
  }

  /** The film was stretched past an end: it comes back without going further away. */
  returnFromStretch(v: number): boolean {
    const { x } = this.film;
    const edge = this.clampFrame(x);
    if (x === edge) return false;
    this.goTo(edge, clamp(v, -1, 1), BOUNCE_W);
    return true;
  }

  /** The strip has nothing further: a little jolt and back. */
  nudge(direction: number): void {
    const edge = this.edge(direction);
    // while one lasts no other comes in
    if (this.o.reducedMotion.matches || Math.abs(this.film.x - edge) > 0.02 || Math.abs(this.film.v) > 0.15)
      return;
    this.bump(edge, direction * NUDGE_SPEED);
  }

  /** Hits an end at speed `v` and bounces. */
  bump(edge: number, v: number): void {
    this.film.bump(edge, v);
    this.wake();
  }

  /** Follows a target that the hand is moving. */
  follow(target: number, w: number): void {
    this.film.follow(target, w);
  }

  /** Touching the film stops it where it is. */
  grab(): void {
    if (this.film.atRest || this.crossfade) return;
    this.film.target = this.film.x;
    this.film.stop();
  }

  /** The finger places the film. */
  dragTo(x: number, v: number): void {
    this.film.x = this.film.target = x;
    this.film.v = v;
    this.wake();
  }

  /** The finger rests: the copy looks clean again. */
  rest(): void {
    this.film.v = 0;
    this.wake();
  }

  /** The entrance: black, the lamp warms up and the film arrives at the title. */
  startEntrance(): void {
    this.warming = 0;
    this.film.x = ENTRY_FROM;
    this.film.w = ENTRY_W;
  }

  /* --- loop --- */

  wake(): void {
    if (!this.request) this.previous = performance.now();
    this.schedule();
  }

  pause(): void {
    cancelAnimationFrame(this.request);
    this.request = 0;
  }

  private schedule(): void {
    if (this.request || document.hidden) return;
    this.request = requestAnimationFrame(this.loop);
  }

  private readonly loop = (now: number): void => {
    this.request = 0;
    const dt = Math.min(0.05, Math.max(0, (now - this.previous) / 1000));
    this.previous = now;
    const moving = this.step(dt);
    this.paint();
    if (moving) this.schedule();
    else if (this.hand !== 'pressing' && this.hand !== 'dragging' && !this.settle.pending)
      this.label.announce(this.frameUnderLamp());
  };

  /** Advances everything by `dt`; `true` while something is still moving. */
  private step(dt: number): boolean {
    let moving = false;
    if (this.warming < WARM_UP) {
      this.warming += dt;
      moving = true;
    }
    if (this.stepFilm(dt)) moving = true;
    if (this.o.intro.step(dt)) moving = true;
    this.beforeArrival();
    this.checkArrival();
    if (this.o.openings.active()?.step(dt)) moving = true;
    return moving;
  }

  private stepFilm(dt: number): boolean {
    if (this.crossfade) {
      const { brightness, jump, done } = this.crossfade.step(dt);
      if (jump && this.film.x !== this.crossfade.to) {
        this.film.target = this.crossfade.to;
        this.film.stop();
      }
      this.brightness = brightness;
      if (done) this.crossfade = undefined;
      return !done;
    }
    if (this.hand === 'dragging' || this.film.atRest) return false;
    this.film.step(dt);
    if (!this.film.atRest) return true;
    this.film.stop();
    this.film.w = DRIVE_W;
    return false;
  }

  private checkArrival(): void {
    const { arrival } = this;
    if (!arrival || !this.isCentred(arrival.frame)) return;
    this.arrival = undefined;
    arrival.run();
  }

  /* --- painting --- */

  frameUnderLamp(): number {
    return this.clampFrame(Math.round(this.film.x));
  }

  measure(): void {
    const { view } = this.o.elements;
    this.width = view.clientWidth;
    this.height = view.clientHeight;
    this.layout = this.o.film.measure(this.width, this.height);
    const { mm, cy, gap } = this.layout;
    view.style.setProperty('--frame-w', `${FRAME_W_MM * mm}px`);
    view.style.setProperty('--frame-h', `${FRAME_H_MM * mm}px`);
    view.style.setProperty('--label-top', `${cy + HALF_FILM_MM * mm + gap}px`);
    this.paint();
  }

  paint(): void {
    const { intro, openings, elements } = this.o;
    const { x } = this.film;
    const lit = smoothstep(this.warming, 0, WARM_UP);
    const inside = openings.active();
    // from any scene one can jump to contact: have its photo ready
    if (inside) openings.contact.preload();
    this.drawFilm(lit, inside?.zoom ?? intro.zoom);
    inside?.frame(this.layout, this.width, this.height, x);
    intro.frame(this.layout, this.width, this.height);
    // label and header go out as soon as one starts going in
    const outside = 1 - Math.min(1, (inside?.progress ?? 0) / 0.18);
    elements.header.style.opacity = outside < 1 ? String(outside) : '';
    this.placeButtons();

    const i = this.frameUnderLamp();
    this.label.show(i);
    const near = clamp((0.44 - Math.abs(x - i)) / 0.3, 0, 1);
    this.label.fade(near * lit * this.brightness * outside * intro.labelOpacity);
  }

  private drawFilm(lit: number, zoom: number): void {
    const { x, v } = this.film;
    // between frames the lamp dims a little: a function of position, without flicker
    const away = Math.min(0.5, Math.abs(x - Math.round(x))) * 2;
    const lamp = (1 - 0.2 * away * away * (3 - 2 * away)) * lit * this.brightness;
    // running, the shine and the scratches show more; still, the copy is clean
    const motion = Math.min(1, Math.abs(v) / 1.4);
    const cold = 1 - Math.min(1, this.warming / WARM_UP);
    this.o.film.draw({ position: x, lamp, warmth: cold * cold, motion, zoom });
  }

  private placeButtons(): void {
    const { mm, cy } = this.layout;
    this.o.elements.frames.forEach(({ button }, i) => {
      const left = this.width / 2 + (i - this.film.x) * this.pitch - (FRAME_W_MM * mm) / 2;
      button.style.transform = `translate(${left}px, ${cy - (FRAME_H_MM * mm) / 2}px)`;
    });
  }
}
