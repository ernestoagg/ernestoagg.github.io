/** Portrait: the phone, with the traffic light zones and the observation coming out of its screen. */
import { query, setLayer } from '../../scripts/lib/dom';
import { PHONE, PHONE_SCREEN, scalePhone } from '../../scripts/scene/devices';
import type { ImageLoader } from '../../scripts/scene/image-loader';
import { readScreenStack } from '../../scripts/scene/screen-stack';
import { PHONE_LIFT, placePhone } from '../../scripts/scene/two-devices';
import { PHONE_INSET } from './geometry';
import { createPages } from './pages';
import { createPopout, type Flight } from './popouts';
import { createSideTimeline, isObservationNear, paintScreen, visit, type Frame, type Side } from './side';
import { FIGURE_ZOOM, LIGHT_SPAN, OBSERVATION, PHONE_EXIT, SCROLL_PX } from './storyboard';
import { createLightZones } from './traffic-light';

export function createPhoneSide(dialog: HTMLDialogElement, loader: ImageLoader): Side {
  const device = query('.acm-phone', dialog);
  const phone = query('.phone', device);
  const zones = createLightZones(dialog);
  const observation = createPopout(dialog, 'phone-observation');
  const [from, to] = LIGHT_SPAN;
  const parts = {
    pages: createPages(device, { scrollPx: SCROLL_PX.phone, zoom: FIGURE_ZOOM.phone }),
    stack: readScreenStack(device),
    light: { from, to, imgs: zones.images },
    popouts: [{ from: OBSERVATION.phone.in[0], to: OBSERVATION.phone.out[1], imgs: observation.images }],
  };
  let height = 1;

  /** From where the observation is on the phone to the centre of the viewport. */
  function flight({ vw, vh }: Frame): Flight {
    const zoom = height / PHONE.height;
    const [x, y, w, h] = OBSERVATION.phone.box;
    return {
      from: {
        x: (x + w / 2 - PHONE_SCREEN.width / 2) * zoom,
        y: -vh * PHONE_LIFT - height / 2 + (PHONE_INSET.pageY + y + h / 2) * zoom,
        width: w * zoom,
      },
      width: Math.min(vw * 0.92, 440, (vh * 0.62 * w) / h),
      y: -vh * 0.07,
    };
  }

  return {
    measure(vw, vh, narrow) {
      height = scalePhone(phone, vw, vh, narrow);
    },
    timeline: createSideTimeline(loader, parts),
    place: (staging) => placePhone(device, PHONE_EXIT, staging),
    hide() {
      setLayer(device, 0);
      zones.hide();
      observation.hide();
    },
    paint(frame) {
      const { u, v, veil, still } = frame;
      const note = visit(v, OBSERVATION.phone);
      if (isObservationNear(u)) observation.request();
      paintScreen(parts, frame);
      observation.write(v, OBSERVATION.phone.writing, still);
      observation.fly(note, flight(frame), veil, still);
      zones.paint({ ...frame, u: v }, height);
      return Math.max(frame.out, note);
    },
  };
}
