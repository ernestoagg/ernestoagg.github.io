/** Data drawn on top of the Nuxxo captures. */

/** Stripe's test card, as typed into the recreated sheet. */
export const CARD_VALUES = { number: '4242 4242 4242 4242', expiry: '12 / 30', cvc: '123', zip: '33155' };
export type CardField = keyof typeof CARD_VALUES;

/** left edge of each month's bar in the analytics capture, in its pixels (3 per point) */
export const ANALYTICS_BAR_X = [116, 302, 488, 674, 860, 1046];

/** top of the recreated payment sheet, in screen points (.nx-stripe) */
export const STRIPE_SHEET_TOP = 392;
