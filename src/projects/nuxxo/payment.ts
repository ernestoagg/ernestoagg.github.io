/** Stripe's sheet: the card is typed, paid and confirmed. */
import { query, queryAll } from '../../scripts/lib/dom';
import { progress } from '../../scripts/lib/math';
import { CARD_VALUES, type CardField } from './mockup-data';
import { PAYMENT, startOf } from './storyboard';

/** the caret blinks in a field slightly before and after typing in it */
const CARET_MARGIN = 0.03;

function createField(dialog: HTMLDialogElement, name: CardField, start: number) {
  const field = query(`[data-field="${name}"]`, dialog);
  const placeholder = query('[data-placeholder]', field);
  const typed = query('[data-typed]', field);
  const caret = query('.st-caret', field);
  const value = CARD_VALUES[name];
  const [from, to] = PAYMENT.typing[name];

  return (u: number): void => {
    const length = Math.round(value.length * progress(u, start + from, start + to));
    typed.textContent = value.slice(0, length);
    placeholder.style.display = length ? 'none' : '';
    caret.style.opacity = u >= start + from - CARET_MARGIN && u < start + to + CARET_MARGIN ? '1' : '0';
  };
}

export function createPayment(dialog: HTMLDialogElement): (u: number, still: boolean) => void {
  const start = startOf('stripe');
  const fields = (['number', 'expiry', 'cvc', 'zip'] as const).map((name) =>
    createField(dialog, name, start),
  );
  const brand = query('.st-visa', dialog);
  const button = query('.st-button', dialog);
  const states = queryAll('[data-state]', button);
  const spinner = query<SVGElement>('.st-spinner', dialog);

  return (u, still) => {
    for (const paint of fields) paint(u);
    brand.style.opacity = u >= start + PAYMENT.typing.number[0] ? '1' : '0';
    /* pay, processing, done: in the order of the markup */
    const state = u < start + PAYMENT.processing ? 0 : u < start + PAYMENT.done ? 1 : 2;
    states.forEach((element, i) => (element.style.opacity = i === state ? '1' : '0'));
    button.style.background = state === 2 ? '#24a148' : '';
    spinner.style.transform = still ? '' : `rotate(${(u - start) * 900}deg)`;
  };
}
