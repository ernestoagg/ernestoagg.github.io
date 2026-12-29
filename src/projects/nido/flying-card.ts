/** The photo of the chosen card grows into the gallery: the frame changes shape and the photo never distorts. */
import { query } from '../../scripts/lib/dom';
import { lerp } from '../../scripts/lib/math';

/* the photo of the chosen card and the large one of the gallery, in points of the web: x, y, width, height */
const CARD = [20, 146, 332, 249] as const;
const GALLERY = [100, 129, 821.33, 488] as const;

export function createFlyingCard(site: HTMLElement) {
  const frame = query('.nw-flyer', site);
  const photo = query('img', frame);
  const landed = query('.nw-gallery-main img', site);

  return (t: number): void => {
    const x = lerp(CARD[0], GALLERY[0], t);
    const y = lerp(CARD[1], GALLERY[1], t);
    const w = lerp(CARD[2], GALLERY[2], t);
    const h = lerp(CARD[3], GALLERY[3], t);
    const [, , fullWidth, fullHeight] = GALLERY;
    // the whole photo (4:3) is W x W*0.75; `cover` scales it to cover the frame of each moment
    const cover = Math.max(w / fullWidth, h / (fullWidth * 0.75));
    frame.style.transform = `translate(${x}px, ${y}px) scale(${w / fullWidth}, ${h / fullHeight})`;
    photo.style.transform = `translate(-50%, -50%) scale(${(cover * fullWidth) / w}, ${(cover * fullHeight) / h})`;

    const arrived = t === 1;
    frame.style.visibility = arrived ? 'hidden' : '';
    landed.style.opacity = arrived ? '1' : '0';
  };
}
