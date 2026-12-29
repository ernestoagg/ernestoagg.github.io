/**
 * The intro: the photo of frame 0 full screen; on swiping, the camera pulls back to the strip.
 * `position` goes from 0 (the photo) to 1 (the strip). Inputs and the loop belong to strip/.
 */
import { placePhoto, type Layout } from '../film/camera';
import { query } from '../lib/dom';
import { clamp, progress, smootherstep } from '../lib/math';
import { INTRO_KEY, store } from '../lib/storage';
import { PointerTrail } from '../motion/pointer-trail';
import { Spring } from '../motion/spring';
import { fadeHeader } from './header-fade';

/** with this much travelled, or with this hurry (travels per second), it completes by itself */
const INTENT = 0.22;
const HURRY = 0.9;
/** seconds of a whole travel without a gesture, and of the crossfade with reduced motion */
const DURATION = 1.1;
const CROSSFADE = 0.28;
/** spring stiffness: following the hand, on release, and in a hurry */
const HAND_W = 16;
const RELEASE_W = 8;
const HURRY_W = 16;

/** travel driven by the clock, when there is no gesture to inherit from */
interface Timed {
  t: number;
  duration: number;
  from: number;
}

function findElements(view: HTMLElement) {
  const find = (selector: string): HTMLElement => query(selector, view);
  const layer = find('.intro');
  const photo = find('.intro-photo');
  return {
    layer,
    photo,
    img: query<HTMLImageElement>('img', photo),
    shade: find('.intro-shade'),
    title: find('.intro-title'),
    hint: find('.intro-hint'),
    strip: [find('ul'), find('.strip-footer')],
    nav: query('.site-header nav'),
  };
}

export class Intro {
  active: boolean;
  private readonly root = document.documentElement;
  private readonly el: ReturnType<typeof findElements>;
  private readonly spring = new Spring();
  private readonly trail = new PointerTrail();
  private timed: Timed | undefined;

  constructor(
    view: HTMLElement,
    private readonly reducedMotion: MediaQueryList,
    /** gets the focus when the intro closes with it inside */
    private readonly returnTarget: HTMLElement,
  ) {
    this.el = findElements(view);
    this.active = this.root.classList.contains('has-intro');
    this.setStripInert(this.active);
    this.revealPhoto();
  }

  /** where it is heading */
  get target(): number {
    return this.spring.target;
  }

  /** what the canvas has to do, as when entering a frame */
  get zoom(): number {
    return this.active && !this.reducedMotion.matches ? 1 - this.position : 0;
  }

  /** the label of the strip appears at the end of the travel */
  get labelOpacity(): number {
    if (!this.active) return 1;
    return this.reducedMotion.matches ? this.position : clamp((this.position - 0.8) / 0.2, 0, 1);
  }

  private get position(): number {
    return clamp(this.spring.x, 0, 1);
  }

  /** The hand moves `d` travels forwards or backwards; `true` if that is enough to pass it. */
  push(d: number, t: number): boolean {
    if (!this.active) return false;
    this.skipFadeIn();
    if (this.timed) {
      this.timed = undefined;
      this.spring.target = this.spring.x;
    }
    this.spring.w = HAND_W;
    this.spring.target = clamp(this.spring.target + d, 0, 1);
    this.trail.add(this.spring.target, t);
    if (this.spring.target < 1) return false;
    this.spring.w = RELEASE_W;
    return true;
  }

  /** The hand lets go or stops: it is never left halfway. `true` if it completes. */
  release(t: number): boolean {
    const v = this.trail.velocity(t);
    this.trail.clear();
    const forward = v > HURRY || (v > -HURRY && this.spring.target >= INTENT);
    this.travel(forward ? 1 : 0);
    return forward;
  }

  complete(fast = false): void {
    this.travel(1, fast);
  }

  /** the hand goes back with a notch */
  back(): void {
    this.travel(0);
  }

  /** once more, from the strip */
  restart(): void {
    if (this.active) return;
    const hadFocus = document.activeElement === this.returnTarget;
    this.active = true;
    this.spring.x = this.spring.target = 1;
    this.root.classList.add('has-intro', 'intro-far');
    if (hadFocus) this.el.hint.focus({ preventScroll: true });
    this.setStripInert(true);
    this.travel(0);
  }

  /** straight to the strip, without travelling */
  cut(): void {
    if (!this.active) return;
    const hadFocus = document.activeElement === this.el.hint;
    this.active = false;
    this.timed = undefined;
    this.spring.x = this.spring.target = 1;
    this.spring.v = 0;
    this.skipFadeIn();
    this.setStripInert(false);
    this.root.classList.remove('has-intro', 'intro-far');
    if (hadFocus) this.returnTarget.focus({ preventScroll: true });
    store(INTRO_KEY, '1');
  }

  step(dt: number): boolean {
    if (!this.active) return false;
    const { spring } = this;
    const before = spring.x;
    if (this.timed) this.stepTimed(this.timed, dt);
    else if (!spring.atRest) spring.step(dt);
    if (!this.timed && spring.target === 1 && spring.x > 0.998) {
      this.cut();
      return true;
    }
    if (!this.timed && spring.atRest) spring.stop();
    return !!this.timed || spring.x !== before || !spring.atRest;
  }

  frame(layout: Layout, w: number, h: number): void {
    if (!this.active) return;
    const still = this.reducedMotion.matches;
    const e = still ? 1 : 1 - this.position;
    const { photo, layer, shade, title, hint, nav } = this.el;
    placePhoto(photo, layout, w, h, e, 0);
    photo.style.opacity = String(progress(e, 0.3, 0.8));
    layer.style.opacity = still ? String(1 - this.position) : '';
    const text = still ? 1 : 1 - clamp(this.position / 0.2, 0, 1);
    shade.style.opacity = title.style.opacity = hint.style.opacity = String(text);
    hint.style.pointerEvents = text > 0.5 ? '' : 'none';
    this.root.classList.toggle('intro-far', this.position > 0.8);
    fadeHeader(nav, layout, w, h, e);
  }

  /** Towards one end on its own. */
  private travel(to: 0 | 1, fast = false): void {
    if (!this.active) return;
    this.skipFadeIn();
    const { spring } = this;
    // already on the way: let it be
    if (this.timed && spring.target === to && !fast) return;
    const stopped = !this.timed && Math.abs(spring.v) < 0.05 && Math.abs(spring.x - (1 - to)) < 0.02;
    if (this.reducedMotion.matches || (stopped && !fast)) {
      const duration = this.reducedMotion.matches ? CROSSFADE : DURATION;
      this.timed = { t: 0, duration, from: this.position };
      spring.target = to;
      spring.v = 0;
    } else {
      this.timed = undefined;
      spring.w = fast ? HURRY_W : RELEASE_W;
      spring.release(to);
    }
  }

  private stepTimed(timed: Timed, dt: number): void {
    const { spring } = this;
    const before = spring.x;
    timed.t += dt / timed.duration;
    const k = clamp(timed.t, 0, 1);
    spring.x = timed.from + (spring.target - timed.from) * smootherstep(k);
    // in case the spring takes over halfway
    spring.v = k === 1 || !dt ? 0 : (spring.x - before) / dt;
    if (k === 1) this.timed = undefined;
  }

  private setStripInert(inert: boolean): void {
    for (const element of this.el.strip) element.inert = inert;
  }

  /** No more waiting: the lamp already warm and the text in place. */
  private skipFadeIn(): void {
    this.el.layer.classList.add('is-ready');
  }

  private revealPhoto(): void {
    const { img, layer } = this.el;
    img.decode().then(
      () => {
        layer.classList.add('is-lit');
        if (this.reducedMotion.matches) this.skipFadeIn();
      },
      () => this.skipFadeIn(),
    );
    img.addEventListener('animationend', () => this.skipFadeIn());
  }
}
