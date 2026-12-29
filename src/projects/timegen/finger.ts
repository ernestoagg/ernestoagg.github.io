/** The finger on the phone: taps on what is pointed at, and the swipe that switches apps. */
import { query } from '../../scripts/lib/dom';
import { lerp, pulse, QUICK_PULSE, smoothstep } from '../../scripts/lib/math';
import { PHONE_SCREEN } from '../../scripts/scene/devices';
import { SWITCH, TAPS } from './storyboard';

/** where the swipe ends, in screen points */
const SWIPE_TOP = 610;
const SWIPE_DISTANCE = 150;

export function createFinger(dialog: HTMLDialogElement): (s: number, still: boolean) => void {
  const dot = query('.tg-tap', dialog);
  const screen = query('.phone-screen', dialog);
  const home = query('.phone-home', dialog);

  /** The centre of `element` in screen points, whatever the zoom of the phone. */
  function centreOf(element: Element): { x: number; y: number } {
    const base = screen.getBoundingClientRect();
    const r = element.getBoundingClientRect();
    const k = base.width / PHONE_SCREEN.width || 1;
    return { x: (r.left + r.width / 2 - base.left) / k, y: (r.top + r.height / 2 - base.top) / k };
  }

  /** The iOS gesture to switch apps: from the home bar up and then sideways. */
  function swipe(s: number, still: boolean): boolean {
    const shown = smoothstep(s, ...SWITCH.fingerIn) * (1 - smoothstep(s, ...SWITCH.fingerOut));
    if (shown === 0) return false;
    const from = centreOf(home).y;
    const up = still ? 0 : smoothstep(s, ...SWITCH.shrink);
    const aside = still ? 0 : smoothstep(s, ...SWITCH.slide);
    const x = PHONE_SCREEN.width / 2 - SWIPE_DISTANCE * aside;
    dot.style.opacity = shown.toFixed(3);
    dot.style.transform = `translate(${x}px, ${lerp(from, SWIPE_TOP, up)}px)`;
    return true;
  }

  function tap(s: number): void {
    const current = TAPS.find(([at]) => s >= at && s < at + QUICK_PULSE.end);
    const shown = current ? pulse(s, current[0]) : 0;
    dot.style.opacity = shown.toFixed(3);
    if (!current || shown === 0) return;
    const { x, y } = centreOf(query(current[1], dialog));
    dot.style.transform = `translate(${x}px, ${y}px)`;
  }

  return (s, still) => {
    if (!swipe(s, still)) tap(s);
  };
}
