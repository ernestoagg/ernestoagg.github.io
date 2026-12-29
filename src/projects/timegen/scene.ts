/** Inside TimeGen and Inure: one phone that clocks in, counts the day and switches from one app to the other. */
import { query, setLayer } from '../../scripts/lib/dom';
import { lerp, smoothstep } from '../../scripts/lib/math';
import { scalePhone } from '../../scripts/scene/devices';
import { createScrollScene } from '../../scripts/scene/scroll-scene';
import type { Scene } from '../../scripts/scene/types';
import { createAppSwitcher, type SwitchState } from './app-switcher';
import { createFinger } from './finger';
import * as story from './storyboard';
import { createWalk } from './walk';
import { createWorkday } from './workday';

interface Viewport {
  w: number;
  h: number;
  narrow: boolean;
}

/** The photo recedes into light, and the phone comes up from below. */
function createStaging(dialog: HTMLDialogElement) {
  const sharp = query('.scene-sharp', dialog);
  const light = query('.scene-light', dialog);
  const phone = query('.tg-phone', dialog);

  return (s: number, veil: number, still: boolean, { w, h, narrow }: Viewport): void => {
    const away = smoothstep(s, 0.15, 0.7);
    sharp.style.opacity = lerp(1, 1 - away, veil).toFixed(3);
    light.style.opacity = (away * veil).toFixed(3);

    const enter = smoothstep(s, 0.25, 0.68);
    const shown = still ? enter : Math.min(1, enter * 3);
    const below = still ? 0 : (1 - enter) * h * 0.8;
    const leave = narrow ? 1 - smoothstep(s, ...story.PHONE_OUT) : 1;
    const x = narrow ? 0 : -Math.min(w * 0.2, 300);
    const y = narrow ? -h * 0.09 : h * 0.015;
    setLayer(phone, shown * leave * veil, `translate(-50%, -50%) translate(${x}px, ${y + below}px)`);
  };
}

/** The clock-in sheet with its map, and what changes on the dashboard behind it. */
function createClockIn(dialog: HTMLDialogElement) {
  const scrim = query('.tg-scrim', dialog);
  const sheet = query('.tg-sheet', dialog);
  const startLit = query('.tg-start i', dialog);
  const idle = query('[data-idle]', dialog);
  const clockedIn = query('[data-clocked-in]', dialog);
  const route = JSON.parse(dialog.dataset['path']!) as [number, number][];
  const walk = createWalk(query('.tg-me', dialog), route);

  return (s: number, still: boolean): void => {
    const up = smoothstep(s, ...story.SHEET.up) * (1 - smoothstep(s, ...story.SHEET.down));
    scrim.style.opacity = (up * 0.5).toFixed(3);
    sheet.style.visibility = up < 0.002 ? 'hidden' : 'visible';
    sheet.style.opacity = still ? up.toFixed(3) : '1';
    sheet.style.transform = still ? '' : `translateY(${(1 - up) * 102}%)`;
    walk(smoothstep(s, ...story.WALK));
    startLit.style.opacity = smoothstep(s, ...story.START_ENABLED).toFixed(3);

    const [from, to] = story.CLOCKED_IN;
    const working = s >= from && s < to;
    idle.hidden = working;
    clockedIn.hidden = !working;
  };
}

/** Which view of each app is on top, and the colour of the status and home bars over it. */
function createViews(dialog: HTMLDialogElement) {
  const view = (name: string): HTMLElement => query(`[data-view="${name}"]`, dialog);
  const activity = view('activity');
  const dashboard = view('dashboard');
  const operations = view('operations');
  const tabs = ['Dashboard', 'Operations'].map((name) => query(`[data-tab="${name}"]`, dialog));
  const screen = query('.phone-screen', dialog);
  const home = query('.phone-home', dialog);

  const fadeIn = (element: HTMLElement, opacity: number): void => {
    element.style.opacity = opacity.toFixed(3);
    element.style.visibility = opacity < 0.002 ? 'hidden' : '';
  };

  return (s: number, { shrunk, slid }: SwitchState): void => {
    fadeIn(activity, smoothstep(s, ...story.ACTIVITY_IN));
    const menu = smoothstep(s, ...story.OPERATIONS_IN);
    fadeIn(operations, menu);
    dashboard.style.visibility = menu >= 1 ? 'hidden' : '';
    const selected = s >= story.OPERATIONS_AT ? 1 : 0;
    tabs.forEach((tab, i) => tab.classList.toggle('is-active', selected === i));

    // the status and home bars, according to what is underneath
    const switching = shrunk > 0.15;
    screen.style.color = switching ? '#fff' : '';
    home.style.background = switching || slid < 0.5 ? '' : '#17171c';
  };
}

export function createTimegenScene(dialog: HTMLDialogElement): Scene {
  const phone = query('.phone', dialog);
  const stage = createStaging(dialog);
  const clockIn = createClockIn(dialog);
  const workday = createWorkday(dialog);
  const switchApps = createAppSwitcher(dialog);
  const showViews = createViews(dialog);
  const finger = createFinger(dialog);
  let viewport: Viewport = { w: 1, h: 1, narrow: false };

  return createScrollScene(dialog, {
    measure(w, h, narrow) {
      viewport = { w, h, narrow };
      scalePhone(phone, w, h, narrow);
    },
    paint(s, veil, still) {
      stage(s, veil, still, viewport);
      clockIn(s, still);
      workday(s);
      showViews(s, switchApps(s, still));
      // last: it measures what the steps above have just moved
      finger(s, still);
    },
    captions: story.CAPTIONS,
    final: story.FINAL,
  });
}
