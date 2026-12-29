/** Going from TimeGen to Inure as when switching apps on iOS. */
import { query } from '../../scripts/lib/dom';
import { progress, smoothstep } from '../../scripts/lib/math';
import { SWITCH } from './storyboard';

/** px from one app to the next, and the corner radius while shrunk */
const APP_PITCH = 392;
const SHRUNK_RADIUS = 48;

export interface SwitchState {
  /** how shrunk the apps are, 0..1 */
  shrunk: number;
  /** how far the second one has come in, 0..1 */
  slid: number;
}

export function createAppSwitcher(dialog: HTMLDialogElement): (s: number, still: boolean) => SwitchState {
  const first = query('[data-app="timegen"]', dialog);
  const second = query('[data-app="inure"]', dialog);
  const apps = [first, second] as const;

  /** With reduced motion there is no travel: the other app appears when tapped. */
  function fade(s: number): SwitchState {
    const slid = progress(s, ...SWITCH.grow);
    first.style.opacity = (1 - slid).toFixed(3);
    second.style.opacity = slid.toFixed(3);
    for (const app of apps) app.style.transform = app.style.borderRadius = '';
    return { shrunk: 0, slid };
  }

  /** It shrinks with the finger, slides to the side and the chosen one grows when tapped. */
  function swipe(s: number): SwitchState {
    const shrunk = smoothstep(s, ...SWITCH.shrink) * (1 - smoothstep(s, ...SWITCH.grow));
    const slid = smoothstep(s, ...SWITCH.slide);
    const scale = 1 - 0.2 * shrunk;
    first.style.transform = `translateX(${-slid * APP_PITCH}px) scale(${scale})`;
    second.style.transform = `translateX(${(1 - slid) * APP_PITCH}px) scale(${scale})`;
    for (const app of apps) {
      app.style.opacity = '1';
      app.style.borderRadius = `${shrunk * SHRUNK_RADIUS}px`;
    }
    return { shrunk, slid };
  }

  return (s, still) => {
    const state = still ? fade(s) : swipe(s);
    first.style.visibility = state.slid >= 1 && state.shrunk <= 0 ? 'hidden' : '';
    second.style.visibility = state.slid <= 0 ? 'hidden' : '';
    return state;
  };
}
