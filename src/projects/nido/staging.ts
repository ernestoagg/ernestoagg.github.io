/** The photo recedes into light, and the laptop and the phone come and go. */
import { query, setLayer } from '../../scripts/lib/dom';
import { lerp, smoothstep } from '../../scripts/lib/math';

export interface Viewport {
  w: number;
  h: number;
  narrow: boolean;
}

/** how far below a device still is before it has entered */
const rise = (entered: number, height: number, still: boolean): number =>
  still ? 0 : (1 - entered) * height;
/** a device is opaque well before it finishes entering */
const appear = (entered: number, still: boolean): number => (still ? entered : Math.min(1, entered * 3));

function createBackdrop(dialog: HTMLDialogElement) {
  const sharp = query('.scene-sharp', dialog);
  const light = query('.scene-light', dialog);
  return (s: number, veil: number): void => {
    const away = smoothstep(s, 0.2, 0.9);
    sharp.style.opacity = lerp(1, 1 - away, veil).toFixed(3);
    light.style.opacity = (away * veil).toFixed(3);
  };
}

/** Landscape: the laptop enters and, when the phone arrives, makes way for it. */
function createWideDevices(laptop: HTMLElement, phone: HTMLElement) {
  return (s: number, veil: number, still: boolean, { w, h }: Viewport): void => {
    const enter = smoothstep(s, 0.3, 0.92);
    const leave = smoothstep(s, 6.45, 6.83);
    const x = still ? 0 : -w * 0.22 * leave;
    const y = rise(enter, h * 0.8, still);
    const scale = still ? 1 : lerp(1, 0.9, leave);
    setLayer(
      laptop,
      appear(enter, still) * (1 - leave) * veil,
      `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`,
    );

    const arrive = smoothstep(s, 6.53, 6.93);
    const near = -Math.min(w * 0.11, 200);
    // at the end it steps aside for the text; with reduced motion it fades out and in to the side
    const aside = smoothstep(s, 7.25, 7.65);
    const far = -Math.min(w * 0.2, 300);
    const tx = still ? (aside < 0.5 ? near : far) : lerp(near, far, aside);
    setLayer(
      phone,
      appear(arrive, still) * (still ? Math.abs(2 * aside - 1) : 1) * veil,
      `translate(-50%, -50%) translate(${tx}px, ${rise(arrive, h * 0.78, still)}px)`,
    );
  };
}

/** Portrait: only the phone, which leaves the room to the final text. */
function createNarrowDevices(laptop: HTMLElement, phone: HTMLElement) {
  return (s: number, veil: number, still: boolean, { h }: Viewport): void => {
    setLayer(laptop, 0);
    const enter = smoothstep(s, 0.3, 0.92);
    const aside = smoothstep(s, 7.25, 7.65);
    let y = rise(enter, h * 0.78, still) - h * 0.055;
    let scale = 1;
    let shown = appear(enter, still) * veil;
    shown *= 1 - smoothstep(s, 7.25, 7.53);
    if (!still) {
      y -= aside * h * 0.05;
      scale = lerp(1, 0.8, aside);
    }
    setLayer(phone, shown, `translate(-50%, -50%) translate(0px, ${y}px) scale(${scale})`);
  };
}

export function createStaging(dialog: HTMLDialogElement) {
  const laptop = query('.nd-laptop', dialog);
  const phone = query('.nd-phone', dialog);
  return {
    backdrop: createBackdrop(dialog),
    wide: createWideDevices(laptop, phone),
    narrow: createNarrowDevices(laptop, phone),
  };
}
