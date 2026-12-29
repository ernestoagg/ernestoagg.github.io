/** What the scenes share: everything depends on the scroll position, smoothed with a spring. */
import { query, queryAll, setLayer } from '../lib/dom';
import { smoothstep } from '../lib/math';
import { Spring } from '../motion/spring';
import { bindScrollInput } from './scroll-input';
import type { Scene } from './types';

/** stiffness of the spring that follows the scroll */
const SCROLL_W = 11;
/** px a caption travels while it appears or leaves */
const CAPTION_SHIFT = 18;

/** a caption appears between `in0` and `in1` and leaves between `out0` and `out1`, in screens of scroll */
export type CaptionTiming = readonly [in0: number, in1: number, out0: number, out1: number];

export interface SceneParts {
  measure(vw: number, vh: number, narrow: boolean): void;
  /** `s` in screens of scroll; `still` is reduced motion */
  paint(s: number, veil: number, still: boolean): void;
  /** one per `.scene-caption`, in order */
  captions: ReadonlyArray<CaptionTiming>;
  /** when the final text appears */
  final: readonly [number, number];
}

export interface ScrollScene extends Scene {
  /** Something that was awaited has arrived (image-loader.ts). */
  repaint(): void;
}

/** The elements every scene dialog has (SceneDialog.astro). */
interface Chrome {
  header: HTMLElement;
  title: HTMLElement;
  hint: HTMLElement;
  final: HTMLElement;
  captions: HTMLElement[];
}

const findChrome = (dialog: HTMLDialogElement): Chrome => ({
  header: query('.scene-header', dialog),
  title: query('.scene-title', dialog),
  hint: query('.scene-hint', dialog),
  final: query('.scene-final', dialog),
  captions: queryAll('.scene-caption', dialog),
});

/** Title and hint leave on the first scroll; captions come one at a time; the final text stays. */
function paintChrome(chrome: Chrome, parts: SceneParts, s: number, veil: number, still: boolean): void {
  chrome.captions.forEach((caption, i) => {
    const [in0, in1, out0, out1] = parts.captions[i]!;
    const enter = smoothstep(s, in0, in1);
    const leave = smoothstep(s, out0, out1);
    const shift = still ? '' : `translateY(${(1 - enter) * CAPTION_SHIFT - leave * CAPTION_SHIFT}px)`;
    setLayer(caption, enter * (1 - leave) * veil, shift);
  });
  const { final } = chrome;
  const end = smoothstep(s, ...parts.final);
  setLayer(final, end * veil, still ? '' : `translateY(${(1 - end) * CAPTION_SHIFT}px)`);
  final.style.visibility = ''; // its links stay within reach of the keyboard
  final.classList.toggle('is-shown', end > 0.6); // and clickable only once they are seen
}

function paintHeading(chrome: Chrome, s: number, veil: number): void {
  chrome.header.style.opacity = veil.toFixed(3);
  // no `visibility`: it gets the focus on entering, when it cannot be seen yet
  chrome.title.style.opacity = ((1 - smoothstep(s, 0.15, 0.55)) * veil).toFixed(3);
  chrome.hint.style.opacity = ((1 - smoothstep(s, 0, 0.09)) * veil).toFixed(3);
}

export function createScrollScene(dialog: HTMLDialogElement, parts: SceneParts): ScrollScene {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const chrome = findChrome(dialog);
  const scroller = query('.scene-scroller', dialog);
  const spring = new Spring();
  spring.w = SCROLL_W;
  let veil = 0;
  let frame = 0;
  let previous = 0;
  let viewportHeight = 1;

  function paint(): void {
    const s = spring.x;
    const still = reducedMotion.matches;
    paintHeading(chrome, s, veil);
    parts.paint(s, veil, still);
    paintChrome(chrome, parts, s, veil, still);
  }

  function measure(): void {
    if (!dialog.open) return;
    const width = dialog.clientWidth;
    // on resize the scene is kept, not the scroll pixels
    if (viewportHeight !== dialog.clientHeight) {
      viewportHeight = dialog.clientHeight;
      scroller.scrollTop = spring.target * viewportHeight;
    }
    const narrow = width < 700 && viewportHeight > width;
    dialog.classList.toggle('is-narrow', narrow);
    parts.measure(width, viewportHeight, narrow);
    paint();
  }

  function loop(now: number): void {
    frame = 0;
    const dt = Math.min(0.05, Math.max(0, (now - previous) / 1000));
    previous = now;
    spring.step(dt);
    const moving = !spring.atRest;
    if (!moving) spring.stop();
    paint();
    if (moving) frame = requestAnimationFrame(loop);
  }

  function onScroll(): void {
    spring.target = scroller.scrollTop / Math.max(1, viewportHeight);
    if (frame) return;
    previous = performance.now();
    frame = requestAnimationFrame(loop);
  }

  function cancel(): void {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  scroller.addEventListener('scroll', onScroll, { passive: true });
  bindScrollInput(dialog, query('.scene-stage', dialog), scroller);
  // reaching the final links with the keyboard goes all the way down
  chrome.final.addEventListener('focusin', () => scroller.scrollTo({ top: scroller.scrollHeight }));
  new ResizeObserver(measure).observe(dialog);

  return {
    repaint() {
      if (dialog.open && !frame) paint();
    },
    reset() {
      cancel();
      scroller.scrollTop = 0;
      spring.x = spring.target = spring.v = 0;
      measure();
    },
    toEnd() {
      cancel();
      scroller.scrollTop = scroller.scrollHeight;
      spring.x = spring.target = scroller.scrollTop / Math.max(1, viewportHeight);
      spring.v = 0;
      paint();
    },
    veil(amount) {
      veil = amount;
      paint();
    },
  };
}
