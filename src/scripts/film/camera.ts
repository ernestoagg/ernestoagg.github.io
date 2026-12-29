/** Dimensions of the film and where each frame falls on screen: strip view and zoom into a frame. */

/** 70 mm film, in millimetres. */
export const PITCH_MM = 71.1;
export const FRAME_W_MM = 70.41;
export const FRAME_H_MM = 52.63;

export interface Layout {
  /** CSS px per mm */
  mm: number;
  /** axis of the film, CSS px from the top */
  cy: number;
  /** air between the strip and the label, CSS px */
  gap: number;
}

export function layoutFor(w: number, h: number): Layout {
  const phone = w < 700 && h > w;
  const mm = phone ? (w * 0.72) / FRAME_W_MM : Math.min(h * 0.27, 270) / FRAME_H_MM;
  // strip and label centred together in what the header leaves free
  const gap = Math.min(34, h * 0.045);
  const labelHeight = 58;
  const headerHeight = 52;
  return { mm, gap, cy: (h + headerHeight - gap - labelHeight) / 2 };
}

/** Zooming into a frame: the scale grows in constant proportion until the photo covers the screen. */
export function zoomInto(layout: Layout, w: number, h: number, e: number): { mm: number; cy: number } {
  const full = Math.max(w / FRAME_W_MM, h / FRAME_H_MM);
  const mm = layout.mm * (full / layout.mm) ** e;
  // the centre moves at the pace of the scale: a single point of the screen stays still
  const k = Math.abs(full - layout.mm) < 1e-6 ? e : (mm - layout.mm) / (full - layout.mm);
  return { mm, cy: layout.cy + (h / 2 - layout.cy) * k };
}

/** Places the high resolution photo that takes over from the canvas where its frame is at zoom `e`;
 * `offset`, in frames from the lamp. */
export function placePhoto(
  photo: HTMLElement,
  layout: Layout,
  w: number,
  h: number,
  e: number,
  offset: number,
): void {
  const full = Math.max(w / FRAME_W_MM, h / FRAME_H_MM);
  const camera = zoomInto(layout, w, h, e);
  const x = offset * PITCH_MM * camera.mm;
  photo.style.width = `${FRAME_W_MM * full}px`;
  photo.style.height = `${FRAME_H_MM * full}px`;
  photo.style.transform =
    e === 1
      ? 'translate(-50%, -50%)'
      : `translate(-50%, -50%) translate(${x}px, ${camera.cy - h / 2}px) scale(${camera.mm / full})`;
}
