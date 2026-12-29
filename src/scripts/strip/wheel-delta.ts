/** A wheel event in px, telling a mouse notch apart from a trackpad. */

export interface WheelDelta {
  dx: number;
  dy: number;
  notch: boolean;
}

/** px per line when the browser counts in lines */
const LINE_PX = 33;
/** px a notch is worth at least */
const NOTCH_PX = 100;

type LegacyWheelEvent = WheelEvent & { wheelDeltaX?: number; wheelDeltaY?: number };

export function readWheelDelta(e: LegacyWheelEvent, pageHeight: number): WheelDelta {
  const unit = e.deltaMode === 1 ? LINE_PX : e.deltaMode === 2 ? pageHeight : 1;
  let notch = false;
  const read = (delta: number, raw = 0): number => {
    if (!raw || raw % 120 !== 0) return delta;
    // a trackpad always gives -3 × delta; a mouse notch does not
    if (raw !== -3 * delta) notch = true;
    // on macOS a notch may bring only 4 px
    return Math.abs(delta) < 40 ? Math.sign(delta) * NOTCH_PX : delta;
  };
  const dx = read(e.deltaX * unit, e.wheelDeltaX);
  const dy = read(e.deltaY * unit, e.wheelDeltaY);
  return { dx, dy, notch };
}
