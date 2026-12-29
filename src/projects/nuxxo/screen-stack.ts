/** The app's screens, stacked, and how each one replaces the one before. */
import { query, setLayer } from '../../scripts/lib/dom';
import { smoothstep } from '../../scripts/lib/math';
import { openSheet } from './sheet';
import { type Screen, SCREENS } from './storyboard';

/** a screen of the storyboard with its elements */
export interface Layer extends Screen {
  el: HTMLElement;
  /** the part that rises on bottom sheets, and what dims what is under it */
  sheet: HTMLElement | null;
  veil: HTMLElement | null;
  sheetTop: number;
  /** darkens a screen while another one covers it */
  shade: HTMLElement;
}

const findLayers = (dialog: HTMLDialogElement): Layer[] =>
  SCREENS.map((screen) => {
    const el = query(`[data-screen="${screen.id}"]`, dialog);
    return {
      ...screen,
      el,
      sheet: el.querySelector<HTMLElement>('.nx-sheet'),
      veil: el.querySelector<HTMLElement>('.nx-veil'),
      sheetTop: Number(el.dataset['sheetTop'] ?? 0),
      shade: query('.nx-shade', el),
    };
  });

function show(layer: Layer, opacity: number, transform = '', z = '', shade = 0): void {
  setLayer(layer.el, opacity, transform);
  layer.el.style.zIndex = z;
  layer.shade.style.opacity = shade.toFixed(3);
}

function hide(layer: Layer): void {
  setLayer(layer.el, 0);
  layer.el.style.zIndex = '';
  layer.shade.style.opacity = '0';
}

/** `next` halfway (`t`) through replacing `previous`. */
function paintTransition(next: Layer, previous: Layer, t: number, still: boolean): void {
  /* with reduced motion everything is a cross-fade */
  const transition = still ? 'instant' : next.transition;
  openSheet(previous, 1, still);
  openSheet(next, 1, still);
  switch (transition) {
    case 'push':
      show(previous, 1, `translateX(${-30 * t}%)`, '', 0.45 * t);
      show(next, 1, `translateX(${100 * (1 - t)}%)`, '2');
      break;
    case 'slide-up':
      show(previous, 1, '', '', 0.55 * t);
      show(next, 1, `translateY(${100 * (1 - t)}%)`, '2');
      break;
    case 'slide-down':
      show(next, 1, '', '', 0.45 * (1 - t));
      show(previous, 1, `translateY(${100 * t}%)`, '2');
      break;
    case 'sheet':
      show(previous, 1);
      show(next, 1, '', '2');
      openSheet(next, t, still);
      break;
    case 'sheet-close':
      /* the sheet before leaves through the bottom */
      show(next, 1);
      show(previous, 1, '', '2');
      openSheet(previous, 1 - t, still);
      break;
    case 'instant':
    case 'cut':
      show(previous, 1);
      show(next, t, '', '2');
  }
}

export function createScreenStack(dialog: HTMLDialogElement) {
  const layers = findLayers(dialog);
  const notch = query('.nx-notch', dialog);

  return {
    layers,
    /** At most two screens show: the one entering and the one before. */
    paint(u: number, still: boolean): void {
      const index = Math.max(
        0,
        layers.findLastIndex((layer) => u >= layer.at),
      );
      const current = layers[index];
      if (!current) return;
      const previous = layers[index - 1];
      const t =
        index === 0 || !current.duration ? 1 : smoothstep(u, current.at, current.at + current.duration);
      for (const layer of layers) if (layer !== current && !(layer === previous && t < 1)) hide(layer);
      notch.classList.toggle('is-black', current.black ?? false);
      if (t === 1 || !previous) {
        show(current, 1);
        openSheet(current, 1, still);
        return;
      }
      paintTransition(current, previous, t, still);
    },
  };
}
