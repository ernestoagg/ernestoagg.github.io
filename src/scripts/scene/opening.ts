/**
 * Entering a frame and coming back: the zoom (0..1), the high resolution photo that takes over from the
 * canvas, the dialog, the address (#id) and the focus. What is inside is up to each scene.
 */
import { placePhoto, type Layout } from '../film/camera';
import { query, queryAll } from '../lib/dom';
import { clamp, progress, smootherstep } from '../lib/math';
import type { Scene } from './types';

/** `false`, placed at once; 'content', the photo at once and the inside fades in */
export type ShowMode = boolean | 'content';

export interface Opening {
  readonly id: string;
  /** position of its frame on the strip */
  readonly index: number;
  readonly active: boolean;
  /** linear clock 0..1 */
  readonly progress: number;
  /** what moves the camera, already eased */
  readonly zoom: number;
  preload(): void;
  open(from: HTMLElement, state?: Record<string, unknown>): void;
  show(mode: ShowMode): void;
  /** Jumps to the end and moves the focus to what has to be used there. */
  toEnd(): void;
  /** Advances one frame; `true` while there is more to do. */
  step(dt: number): boolean;
  frame(layout: Layout, w: number, h: number, position: number): void;
  /** Closes at once. */
  cut(): void;
  hide(): void;
}

export interface OpeningOptions {
  id: string;
  index: number;
  dialog: HTMLDialogElement;
  scene: Scene;
  reducedMotion: MediaQueryList;
  /** what stays inert behind the dialog */
  background: HTMLElement[];
  /** gets the focus back if it was not opened from anything else */
  origin: HTMLElement;
  onChange: () => void;
  onClose: () => void;
  /** "Contact" was clicked inside */
  onContact: () => void;
}

/** seconds of the zoom, and what it takes to turn around when interrupted */
const DURATION = 1.12;
const REDUCED_DURATION = 0.28;
const TURN = 0.16;
/** seconds the inside takes to leave and to appear */
const VEIL_OUT = 0.26;
const VEIL_IN = 0.45;

/** Starts and brakes softly, and stays reversible at any point. */
const ease = (t: number): number => smootherstep(t) * 0.5 + t * t * (3 - 2 * t) * 0.5;

/** The motion of going in and out: first it arrives, then the inside appears; leaving, the other way. */
class Transition {
  /** linear progress of the zoom, and its speed */
  zoom = 0;
  private speed = 0;
  /** how much of the inside shows */
  veil = 0;
  /** 1 going in, 0 going out */
  target = 0;

  get isOpen(): boolean {
    return this.target === 1 && this.zoom === 1;
  }

  jumpInside(veil: number): void {
    this.zoom = 1;
    this.veil = veil;
    this.speed = 0;
  }

  reset(): void {
    this.target = this.zoom = this.veil = this.speed = 0;
  }

  /** `true` while something moved; `veiled` when the veil is what changed. */
  step(dt: number, reduced: boolean): { moving: boolean; veiled: boolean } {
    if (this.target === 0 && this.veil > 0) {
      this.veil = Math.max(0, this.veil - dt / VEIL_OUT);
      return { moving: true, veiled: true };
    }
    if (this.zoom !== this.target) {
      const duration = reduced ? REDUCED_DURATION : DURATION;
      const wanted = (this.target ? 1 : -1) / duration;
      const change = dt / TURN / duration;
      this.speed += clamp(wanted - this.speed, -change, change);
      this.zoom = clamp(this.zoom + this.speed * dt, 0, 1);
      if (this.zoom === this.target) this.speed = 0;
      return { moving: true, veiled: false };
    }
    if (this.target === 1 && this.veil < 1) {
      this.veil = Math.min(1, this.veil + dt / VEIL_IN);
      return { moving: true, veiled: true };
    }
    return { moving: false, veiled: false };
  }

  get isGone(): boolean {
    return this.target === 0 && this.zoom === 0 && this.veil === 0;
  }
}

/** The high resolution photo of the dialog: asks for everything inside once, and knows when it is ready. */
class ScenePhoto {
  readonly element: HTMLElement;
  private readonly img: HTMLImageElement;
  private requested = false;
  loaded = false;

  constructor(
    private readonly dialog: HTMLDialogElement,
    private readonly onLoad: () => void,
  ) {
    this.element = query('.scene-photo', dialog);
    this.img = query<HTMLImageElement>('img', this.element);
  }

  preload(): void {
    if (this.requested) return;
    this.requested = true;
    for (const img of queryAll<HTMLImageElement>('img', this.dialog)) img.loading = 'eager';
    this.img.decode().then(
      () => {
        this.loaded = true;
        this.onLoad();
      },
      () => (this.requested = false),
    );
  }
}

export class SceneOpening implements Opening {
  readonly id: string;
  readonly index: number;
  active = false;
  private readonly photo: ScenePhoto;
  private readonly transition = new Transition();
  /** waiting for history.back() to arrive */
  private goingBack = false;
  private returnFocus: HTMLElement;

  constructor(private readonly o: OpeningOptions) {
    this.id = o.id;
    this.index = o.index;
    this.returnFocus = o.origin;
    this.photo = new ScenePhoto(o.dialog, () => o.onChange());
    this.bindDialog();
  }

  get progress(): number {
    return this.o.reducedMotion.matches ? 0 : this.transition.zoom;
  }

  get zoom(): number {
    return this.o.reducedMotion.matches ? 0 : ease(this.transition.zoom);
  }

  preload(): void {
    this.photo.preload();
  }

  open(from: HTMLElement, state?: Record<string, unknown>): void {
    this.returnFocus = from;
    const hash = `#${this.id}`;
    if (location.hash !== hash) history.pushState({ ...state, scene: this.id }, '', hash);
    this.show(true);
  }

  show(mode: ShowMode): void {
    const { transition } = this;
    transition.target = 1;
    this.goingBack = false;
    if (!this.active) this.enter();
    if (mode !== true) {
      transition.jumpInside(mode === 'content' ? 0 : 1);
      this.o.scene.veil(transition.veil);
    }
    this.updateDialog();
    this.o.onChange();
  }

  hide(): void {
    if (!this.active) return;
    this.transition.target = 0;
    this.goingBack = false;
    this.updateDialog();
    this.o.onChange();
  }

  cut(): void {
    if (!this.active) return;
    this.transition.reset();
    this.finish();
  }

  toEnd(): void {
    this.o.scene.toEnd();
    this.o.dialog.querySelector<HTMLElement>('[data-end-focus]')?.focus({ preventScroll: true });
  }

  step(dt: number): boolean {
    if (!this.active) return false;
    const { transition } = this;
    const { moving, veiled } = transition.step(dt, this.o.reducedMotion.matches);
    if (veiled) this.o.scene.veil(transition.veil);
    this.updateDialog();
    if (!transition.isGone) return moving;
    transition.reset();
    this.finish();
    return true; // one more frame: the strip, as it was
  }

  frame(layout: Layout, w: number, h: number, position: number): void {
    const still = this.o.reducedMotion.matches;
    const e = still ? 1 : ease(this.transition.zoom);
    placePhoto(this.photo.element, layout, w, h, e, still ? 0 : this.index - position);
    this.photo.element.style.opacity = String(this.photo.loaded ? (still ? 1 : progress(e, 0.3, 0.8)) : 0);
  }

  private enter(): void {
    const { dialog, scene, background } = this.o;
    this.active = true;
    this.photo.preload();
    scene.veil(0);
    for (const element of background) element.inert = true;
    dialog.showModal();
    scene.reset();
    dialog.querySelector<HTMLElement>('[autofocus]')?.focus({ preventScroll: true });
  }

  private finish(): void {
    const { dialog, background, onClose } = this.o;
    this.active = false;
    for (const element of background) element.inert = false;
    if (dialog.open) dialog.close();
    this.photo.element.style.opacity = '0';
    this.returnFocus.focus({ preventScroll: true });
    onClose();
  }

  private updateDialog(): void {
    const { dialog, reducedMotion } = this.o;
    const { zoom } = this.transition;
    dialog.classList.toggle('is-ready', this.transition.isOpen);
    dialog.classList.toggle('is-covering', zoom === 1);
    dialog.style.opacity = reducedMotion.matches && zoom < 1 ? String(zoom) : '';
  }

  private requestClose(): void {
    if (!this.active || this.goingBack) return;
    if ((history.state as { scene?: string } | null)?.scene === this.id) {
      this.goingBack = true;
      history.back();
    } else {
      history.replaceState(null, '', location.pathname + location.search);
      this.hide();
    }
  }

  /** Back, Escape and the system back gesture close; "Contact" asks for it. */
  private bindDialog(): void {
    const { dialog, onContact } = this.o;
    const close = (e?: Event): void => {
      e?.preventDefault();
      this.requestClose();
    };
    for (const x of queryAll('[data-back]', dialog)) x.addEventListener('click', () => close());
    for (const x of queryAll('[data-contact]', dialog))
      x.addEventListener('click', (e) => {
        e.preventDefault();
        onContact();
      });
    dialog.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close(e);
    });
    // the system back gesture arrives as "cancel"
    dialog.addEventListener('cancel', close);
    dialog.addEventListener('close', () => {
      if (this.active && !dialog.open) dialog.showModal();
    });
  }
}
