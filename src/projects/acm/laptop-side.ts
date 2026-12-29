/** Landscape: the laptop, with the traffic light, the observation and a warning coming out of its screen. */
import { query, setLayer } from '../../scripts/lib/dom';
import { LAPTOP } from '../../scripts/scene/devices';
import type { ImageLoader } from '../../scripts/scene/image-loader';
import { readScreenStack } from '../../scripts/scene/screen-stack';
import { measureLaptop, placeLaptop } from '../../scripts/scene/two-devices';
import { LAPTOP_INSET } from './geometry';
import { createPages } from './pages';
import { createPopout, type Flight } from './popouts';
import { createSideTimeline, isObservationNear, paintScreen, visit, type Frame, type Side } from './side';
import { FIGURE_ZOOM, LIGHT_SPAN, OBSERVATION, SCROLL_PX, WARNING } from './storyboard';
import { createLightCard } from './traffic-light';

export function createLaptopSide(dialog: HTMLDialogElement, loader: ImageLoader): Side {
  const device = query('.acm-laptop', dialog);
  const card = createLightCard(dialog);
  const observation = createPopout(dialog, 'web-observation');
  const warning = createPopout(dialog, 'web-warning');
  const [from, to] = LIGHT_SPAN;
  const parts = {
    pages: createPages(device, { scrollPx: SCROLL_PX.web, zoom: FIGURE_ZOOM.web }),
    stack: readScreenStack(device),
    light: { from, to, imgs: card.images },
    popouts: [
      { from: OBSERVATION.web.in[0], to: OBSERVATION.web.out[1], imgs: observation.images },
      { from: WARNING.in[0], to: WARNING.out[1], imgs: warning.images },
    ],
  };
  let width = 1;

  /** The flight from `box`, on the laptop's screen, to the centre of the viewport. */
  function flight(
    [x, y, w, h]: readonly [number, number, number, number],
    max: number,
    frame: Frame,
  ): Flight {
    const { vw, vh } = frame;
    const zoom = width / LAPTOP.width;
    return {
      from: {
        x: -width / 2 + (LAPTOP_INSET.x + x + w / 2) * zoom,
        y: vh * 0.46 - (LAPTOP.height * zoom) / 2 + (LAPTOP_INSET.y + y + h / 2) * zoom - vh / 2,
        width: w * zoom,
      },
      width: Math.min(vw * 0.86, max),
      y: -vh * 0.06,
    };
  }

  return {
    measure(vw, vh) {
      width = measureLaptop(device, vw, vh);
      card.measure(vw);
    },
    timeline: createSideTimeline(loader, parts),
    place: (staging) => placeLaptop(device, width, staging),
    hide() {
      setLayer(device, 0);
      card.hide();
      observation.hide();
      warning.hide();
    },
    paint(frame) {
      const { u, v, veil, still } = frame;
      const note = visit(v, OBSERVATION.web);
      const notice = visit(v, WARNING);
      if (isObservationNear(u)) observation.request();
      paintScreen(parts, frame);
      observation.write(v, OBSERVATION.web.writing, still);
      observation.fly(note, flight(OBSERVATION.web.box, 1040, frame), veil, still);
      warning.fly(notice, flight(WARNING.box, 1180, frame), veil, still);
      card.paint({ ...frame, u: v }, width);
      return Math.max(frame.out, note, notice);
    },
  };
}
