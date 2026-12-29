/** Where the photo, the phone and the laptop are: side by side in landscape, taking turns in portrait. */
import { query, setLayer } from '../../scripts/lib/dom';
import { lerp, smoothstep } from '../../scripts/lib/math';
import { laptopWidth, LAPTOP, scaleLaptop, scalePhone } from '../../scripts/scene/devices';
import { STAGING, WEB_START } from './storyboard';

/** size of the phone in front of the laptop, relative to its size on its own */
const IN_FRONT = 0.66;

interface Moment {
  /** screens of scroll */
  s: number;
  /** the same on the web clock */
  w: number;
  veil: number;
  still: boolean;
}

/** whether each device has something to show */
interface Ready {
  app: boolean;
  web: boolean;
}

/** the viewport and the size each device takes in it */
interface View {
  vw: number;
  vh: number;
  narrow: boolean;
  phoneHeight: number;
  laptopPx: number;
}

/** the elements that are moved around */
interface Devices {
  phone: HTMLElement;
  laptop: HTMLElement;
}

/** how far a device still is from its place as it comes in; with reduced motion it does not travel */
const offset = (t: number, px: number, still: boolean): number => (still ? 0 : (1 - t) * px);
/** opacity of a device coming in: solid early on, unless it has to fade */
const appear = (t: number, still: boolean): number => (still ? t : Math.min(1, t * 3));

/** x of the laptop in landscape, from the centre */
const laptopLeft = (vw: number): number => -Math.min(vw * 0.04, 60);

/** The photo and its title, then the photo turning into light. */
function createBackdrop(dialog: HTMLDialogElement) {
  const sharp = query('.scene-sharp', dialog);
  const light = query('.scene-light', dialog);
  const image = query('.scene-light img', dialog);

  return ({ s, w, veil, still }: Moment, { vw, narrow }: View): void => {
    const away = smoothstep(s, ...STAGING.photoAwayScroll);
    /* in landscape the backdrop moves aside slowly: the right tail light is not left behind the captions */
    const aside = still ? 1 : smoothstep(s, ...STAGING.photoShiftScroll);
    const further = still ? 0 : smoothstep(w, ...STAGING.photoShiftWeb);
    const shift = narrow ? 0 : -vw * lerp(0.2 * aside, 0.27, further);
    /* the image moves, not the layer: so it always covers the same when crossing with the sharp one */
    image.style.transform = `translateX(${shift}px)`;
    sharp.style.opacity = lerp(1, 1 - away, veil).toFixed(3);
    light.style.opacity = (away * veil).toFixed(3);
  };
}

/** Portrait: both do not fit, so they push each other sideways and the screen is never empty. */
function placeNarrow(
  { phone, laptop }: Devices,
  { s, w, veil, still }: Moment,
  { vw, vh }: View,
  ready: Ready,
): void {
  const enter = smoothstep(s, ...STAGING.phoneInScroll);
  const out = smoothstep(w, ...STAGING.narrowSwap);
  const back = smoothstep(w, ...STAGING.narrowReturn);
  const atEnd = back > 0;
  const side = still ? 0 : vw;
  let y = -vh * (atEnd ? 0.105 : 0.055);
  if (!atEnd) y += offset(enter, vh * 0.78, still);
  const x = atEnd ? -(1 - back) * side : -out * side;
  /* at the end the phone stays away: the final text, with its list, takes the room */
  const shown = atEnd ? 0 : appear(enter, still) * (still ? 1 - out : out < 1 ? 1 : 0);
  setLayer(
    phone,
    shown * veil * Number(ready.app),
    `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${atEnd ? 0.8 : 1})`,
  );
  const laptopShown = still ? out * (1 - back) : out > 0 && back < 1 ? 1 : 0;
  setLayer(
    laptop,
    laptopShown * veil * Number(ready.web),
    `translate(-50%, -50%) translate(${(1 - out + back) * side}px, 0px)`,
  );
}

/** Landscape: the laptop arrives, stays a while and leaves. */
function placeLaptop({ laptop }: Devices, { w, veil, still }: Moment, { vw, vh }: View, ready: Ready): void {
  const arrive = smoothstep(w, ...STAGING.laptopIn);
  const leave = smoothstep(w, ...STAGING.laptopOut);
  const x = laptopLeft(vw) - (still ? 0 : vw * 0.22 * leave);
  const y = offset(arrive, vh * 0.8, still);
  setLayer(
    laptop,
    appear(arrive, still) * (1 - leave) * veil * Number(ready.web),
    `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${still ? 1 : lerp(1, 0.9, leave)})`,
  );
}

/*
 * On its own, left of the text; in front of the laptop, at its bottom right corner; at the end, further left.
 */
function placePhone(
  { phone }: Devices,
  { s, w, veil, still }: Moment,
  { vw, vh, phoneHeight, laptopPx }: View,
  ready: Ready,
): void {
  const enter = smoothstep(s, ...STAGING.phoneInScroll);
  const arrive = smoothstep(w, ...STAGING.laptopIn);
  const back = smoothstep(w, ...STAGING.phoneReturn);
  const alone = -Math.min(vw * 0.11, 200);
  const cornerX = laptopLeft(vw) + laptopPx / 2 - 10;
  const laptopBottom = vh * 0.46 + (laptopPx * LAPTOP.height) / LAPTOP.width / 2;
  const cornerY = laptopBottom + 36 - (phoneHeight * IN_FRONT) / 2 - vh / 2;
  const end = -Math.min(vw * 0.2, 300);
  let x = lerp(lerp(alone, cornerX, arrive), end, back);
  let y = lerp(lerp(offset(enter, vh * 0.78, still), cornerY, arrive), 0, back);
  let scale = lerp(lerp(1, IN_FRONT, arrive), 1, back);
  let shown = appear(enter, still);
  if (still) {
    /* no travelling: it fades out where it is and back in where it belongs */
    const inCorner = arrive >= 0.5 && back < 0.5;
    x = inCorner ? cornerX : back >= 0.5 ? end : alone;
    y = inCorner ? cornerY : 0;
    scale = inCorner ? IN_FRONT : 1;
    shown *= Math.abs(2 * arrive - 1) * Math.abs(2 * back - 1);
  }
  setLayer(
    phone,
    shown * veil * Number(ready.app),
    `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`,
  );
}

export function createStaging(dialog: HTMLDialogElement) {
  const background = createBackdrop(dialog);
  const devices = { phone: query('.nx-phone', dialog), laptop: query('.nx-laptop', dialog) };
  const laptopFrame = query('.laptop', dialog);
  const phoneFrame = query('.phone', dialog);
  let view: View = { vw: 1, vh: 1, narrow: false, phoneHeight: 1, laptopPx: 1 };

  return {
    measure(vw: number, vh: number, narrow: boolean): void {
      const phoneHeight = scalePhone(phoneFrame, vw, vh, narrow);
      const laptopPx = narrow
        ? vw * 0.96
        : laptopWidth(vw, vh, { widthShare: 0.62, max: 880, heightShare: 0.66 });
      scaleLaptop(laptopFrame, laptopPx);
      view = { vw, vh, narrow, phoneHeight, laptopPx };
    },
    paint(s: number, veil: number, still: boolean, ready: Ready): void {
      const moment = { s, w: s - WEB_START, veil, still };
      background(moment, view);
      if (view.narrow) return placeNarrow(devices, moment, view, ready);
      placeLaptop(devices, moment, view, ready);
      placePhone(devices, moment, view, ready);
    },
  };
}
