/** The traffic light out of the screen: whole on top of the laptop, zone by zone above the phone. */
import { query, queryAll, setLayer } from '../../scripts/lib/dom';
import { lerp, smoothstep } from '../../scripts/lib/math';
import { LAPTOP, PHONE } from '../../scripts/scene/devices';
import { PHONE_LIFT } from '../../scripts/scene/two-devices';
import { LAPTOP_INSET, PHONE_INSET } from './geometry';
import { PHONE_LIGHT, VEILS, WEB_LIGHT, ZONE_CHANGES } from './storyboard';

/** share of the card's width, on its right, that the screen crops */
const CROPPED = 9.8;

/** `out`: how far the light is off the screen, 0..1 */
interface LightFrame {
  u: number;
  out: number;
  veil: number;
  still: boolean;
  vh: number;
}

export function createLightCard(dialog: HTMLDialogElement) {
  const card = query('.acm-light', dialog);
  const veils = queryAll('[data-veil]', dialog);
  let width = 1;

  /** From the exact spot it takes on the screen to almost the whole width. */
  function lift({ out, veil, still, vh }: LightFrame, laptop: number): void {
    const zoom = laptop / LAPTOP.width;
    const [x, y, w, h] = WEB_LIGHT;
    const fromX = -laptop / 2 + (LAPTOP_INSET.x + x + w / 2) * zoom;
    const fromY = vh * 0.46 - (LAPTOP.height * zoom) / 2 + (LAPTOP_INSET.y + y + h / 2) * zoom - vh / 2;
    // it fades in where it is, and only once opaque starts to travel
    const travel = still ? 1 : smoothstep(out, 0.2, 1);
    // on screen the card is narrower than whole: the rest appears as it comes out
    card.style.clipPath = travel < 1 ? `inset(-20% ${(1 - travel) * CROPPED}% -20% -20%)` : '';
    const scale = lerp((w * zoom) / width, 1, travel);
    setLayer(
      card,
      Math.min(1, out * 5) * veil,
      `translate(-50%, -50%) translate(${(1 - travel) * fromX}px, ${lerp(fromY, -vh * 0.05, travel)}px) scale(${scale})`,
    );
  }

  /** The three zones go dark and then light up in order. */
  function highlight(u: number): void {
    const veiled = smoothstep(u, ...VEILS.on);
    const [from, to] = VEILS.off;
    veils.forEach((zone, i) => {
      const lit = smoothstep(u, from + i * VEILS.step, to + i * VEILS.step);
      zone.style.opacity = (0.8 * veiled * (1 - lit)).toFixed(3);
    });
  }

  return {
    images: queryAll<HTMLImageElement>('img', card),
    measure(vw: number): void {
      width = Math.min(vw * 0.95, 1320);
      card.style.width = `${width}px`;
    },
    paint(frame: LightFrame, laptop: number): void {
      lift(frame, laptop);
      highlight(frame.u);
    },
    hide: (): void => setLayer(card, 0),
  };
}

export function createLightZones(dialog: HTMLDialogElement) {
  const title = query('.acm-zones-title', dialog);
  const zones = queryAll('[data-zone]', dialog);

  return {
    images: [title, ...zones] as HTMLImageElement[],
    /** From the spot it takes on the screen (centred on the phone) to its place above; then zone by zone. */
    paint({ u, out, veil, still, vh }: LightFrame, phone: number): void {
      const zoom = phone / PHONE.height;
      const [, y, , h] = PHONE_LIGHT;
      const onScreen = vh * (0.5 - PHONE_LIFT) - phone / 2 + (PHONE_INSET.y + y + h / 2) * zoom;
      const fromY = onScreen - (vh * 0.19 + 200);
      const travel = still ? 1 : out;
      const [first = 0, second = 0] = ZONE_CHANGES.map(([from, to]) => smoothstep(u, from, to));
      const current = [1 - first, first * (1 - second), second];
      const where = `translate(0px, ${(1 - travel) * fromY}px) scale(${lerp(0.45, 1, travel)})`;
      const shown = Math.min(1, out * 4) * veil;
      zones.forEach((zone, i) => setLayer(zone, shown * (current[i] ?? 0), where));
      setLayer(title, shown * (still ? 1 : smoothstep(out, 0.6, 1)));
    },
    hide(): void {
      for (const zone of zones) setLayer(zone, 0);
      setLayer(title, 0);
    },
  };
}
