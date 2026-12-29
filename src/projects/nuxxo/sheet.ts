/** A bottom sheet: only the sheet rises, over the screen before, which darkens as in the app. */
import { PHONE_SCREEN } from '../../scripts/scene/devices';
import type { Layer } from './screen-stack';

/** `amount` open, 0..1 */
export function openSheet(layer: Layer, amount: number, still: boolean): void {
  const { el, sheet, veil, sheetTop } = layer;
  const moving = amount < 1 && !still;
  /* Stripe's has its own screen underneath, so its veil stays and nothing behind it shows through */
  const ownBase = layer.kind === 'stripe';
  el.classList.toggle('is-opening', moving && !ownBase);
  if (!sheet || !veil) return;
  veil.style.opacity = ownBase
    ? (0.62 * (still ? 1 : amount)).toFixed(3)
    : moving
      ? (0.71 * amount).toFixed(3)
      : '0';
  sheet.style.transform = moving ? `translateY(${(1 - amount) * (PHONE_SCREEN.height - sheetTop)}px)` : '';
  sheet.style.clipPath = moving && !ownBase ? `inset(${sheetTop}px 0 0 0 round 28px 28px 0 0)` : '';
}
