/** The analytics screen: the header folds, the body moves up and the bars grow. */
import { query, queryAll } from '../../scripts/lib/dom';
import { smoothstep } from '../../scripts/lib/math';
import { scrollUp } from './scroll-up';
import { ANALYTICS, startOf } from './storyboard';

/** points the body moves up as the header folds */
const HEADER_FOLD = 149;

export function createAnalytics(dialog: HTMLDialogElement): (u: number, still: boolean) => void {
  const start = startOf('analytics');
  const body = query('.nx-body', dialog);
  const tallHeader = query('.nx-header-tall', dialog);
  const shortHeader = query('.nx-header-short', dialog);
  const bars = queryAll('.nx-month-bar', dialog);

  return (u, still) => {
    const fold = smoothstep(u, start + ANALYTICS.collapse[0], start + ANALYTICS.collapse[1]);
    const y = scrollUp(body, fold, HEADER_FOLD, still);
    tallHeader.style.clipPath = `inset(0 0 ${y}px 0)`;
    tallHeader.style.opacity = (1 - smoothstep(fold, 0.5, 1)).toFixed(3);
    shortHeader.style.opacity = smoothstep(fold, 0.5, 1).toFixed(3);
    /* each bar grows from its base: the cover on top of it shrinks upwards, one after another */
    const grow = smoothstep(u, start + ANALYTICS.grow[0], start + ANALYTICS.grow[1]);
    bars.forEach((bar, i) => {
      bar.style.transform = `scaleY(${still ? 0 : 1 - smoothstep(grow, i * 0.08, 0.6 + i * 0.08)})`;
    });
  };
}
