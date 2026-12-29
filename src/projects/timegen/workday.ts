/** The clocked-in card: the clock, the hours and the light of the day behind. */
import { query } from '../../scripts/lib/dom';
import { lerp, progress } from '../../scripts/lib/math';
import { DAY, WORKDAY } from './storyboard';

const twoDigits = (n: number): string => String(n).padStart(2, '0');

export function createWorkday(dialog: HTMLDialogElement): (s: number) => void {
  const daylight = query('.tg-day', dialog);
  const clock = query('[data-clock]', dialog);
  const seconds = query('[data-seconds]', dialog);
  const hours = query('[data-hours]', dialog);
  const rest = query('[data-break]', dialog);

  return (s) => {
    const t = progress(s, ...WORKDAY);
    const now = Math.round(lerp(DAY.start, DAY.end, t));
    const [from, to] = DAY.break;
    const onBreak = Math.max(0, Math.min(now, to) - from);
    clock.textContent = `${twoDigits(Math.floor(now / 60))}:${twoDigits(now % 60)}`;
    seconds.textContent = twoDigits(Math.floor(t * 977) % 60);
    hours.textContent = ((now - DAY.start - onBreak) / 60).toFixed(1);
    rest.textContent = (onBreak / 60).toFixed(1);
    // the background light follows: dawn, blue noon and back to dusk
    daylight.style.opacity = Math.sin(Math.PI * t).toFixed(3);
  };
}
