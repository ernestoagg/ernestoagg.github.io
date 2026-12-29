/** Real captures with sample data, served as they are. */
import type { ImageMetadata } from 'astro';

const captures = import.meta.glob<ImageMetadata>('../../assets/acm/{web,mobile}-*.webp', {
  eager: true,
  import: 'default',
});

export function screenshot(name: string): ImageMetadata {
  const image = captures[`../../assets/acm/${name}.webp`];
  if (!image) throw new Error(`Missing screenshot: ${name}`);
  return image;
}
