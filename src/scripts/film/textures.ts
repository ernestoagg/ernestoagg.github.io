/** What gets uploaded to the GPU: one copy of each photo and the edge markings of the film. */
import { FRAME_H_MM, FRAME_W_MM } from './camera';

export const TEXTURE_W = 1024;
export const TEXTURE_H = Math.round((TEXTURE_W * FRAME_H_MM) / FRAME_W_MM);
/** rows of the edge markings texture (the shader assumes the same number) */
const ROWS = 16;

function context2d(w: number, h: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No 2D canvas');
  return context;
}

/** Edge numbering, without trademarks: one row per frame. */
export function edgeMarkings(): HTMLCanvasElement {
  const width = 1024;
  const row = 48;
  const g = context2d(width, row * ROWS);
  g.fillStyle = '#000';
  g.fillRect(0, 0, width, row * ROWS);
  g.fillStyle = '#fff';
  g.textBaseline = 'middle';
  g.font = `500 27px "Archivo Variable", system-ui, sans-serif`;
  g.letterSpacing = '3px';
  for (let i = 0; i < ROWS; i++) {
    const y = i * row + row / 2 + 1;
    // one edge carries the frame number; the other, the edge numbering
    if (i < ROWS / 2) g.fillText(`${4127 + i}`, 150, y);
    else g.fillText(`38 6214 ${4119 + i}+08`, 520, y);
  }
  return g.canvas;
}

export async function loadPhotos(urls: string[]): Promise<HTMLCanvasElement[]> {
  await document.fonts.load('500 27px "Archivo Variable"', '0123456789+');
  return Promise.all(
    urls.map(async (url) => {
      const img = new Image();
      img.src = url;
      await img.decode();
      const g = context2d(TEXTURE_W, TEXTURE_H);
      g.imageSmoothingQuality = 'high';
      // "cover" crop: any aspect ratio fits the gate
      const k = Math.max(TEXTURE_W / img.naturalWidth, TEXTURE_H / img.naturalHeight);
      const w = img.naturalWidth * k;
      const h = img.naturalHeight * k;
      g.drawImage(img, (TEXTURE_W - w) / 2, (TEXTURE_H - h) / 2, w, h);
      return g.canvas;
    }),
  );
}
