/** The finger: each control flashes when it is tapped. */
import { query, queryAll } from '../../scripts/lib/dom';
import { pulse, SLOW_PULSE } from '../../scripts/lib/math';
import { PAYMENT, startOf } from './storyboard';

export function createFinger(dialog: HTMLDialogElement): (u: number) => void {
  const taps = queryAll('.nx-tap[data-at]', dialog).map((el) => ({ el, at: Number(el.dataset['at']) }));
  /* the pay button, on the recreated sheet */
  taps.push({ el: query('.st-button .nx-tap', dialog), at: startOf('stripe') + PAYMENT.tap });

  return (u) => {
    for (const { el, at } of taps) el.style.opacity = pulse(u, at, SLOW_PULSE).toFixed(3);
  };
}
