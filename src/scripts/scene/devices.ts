/** Sizes of the phone and the laptop (Phone.astro, Laptop.astro) and how they are scaled to the screen. */

/** the phone in points, frame included, and its screen */
export const PHONE = { width: 430, height: 902 };
export const PHONE_SCREEN = { width: 402, height: 874 };
/** the laptop in points, base included, and its screen */
export const LAPTOP = { width: 1644, height: 1028 };
export const LAPTOP_SCREEN = { width: 1440, height: 900 };

/** Scales the phone to the viewport and returns its height in px. */
export function scalePhone(phone: HTMLElement, vw: number, vh: number, narrow: boolean): number {
  const height = narrow
    ? Math.min(vh * 0.62, (vw * 0.82 * PHONE.height) / PHONE.width)
    : Math.min(vh * 0.7, 640);
  phone.style.zoom = String(height / PHONE.height);
  return height;
}

/** Width in px of the laptop: a share of the viewport width, capped, without exceeding a share of its height. */
export const laptopWidth = (
  vw: number,
  vh: number,
  { widthShare, max, heightShare }: { widthShare: number; max: number; heightShare: number },
): number => Math.min(vw * widthShare, max, (vh * heightShare * LAPTOP.width) / LAPTOP.height);

export function scaleLaptop(laptop: HTMLElement, width: number): void {
  laptop.style.zoom = String(width / LAPTOP.width);
}
