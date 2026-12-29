/** The real captures of the app and the website, served as they are. Build time only. */
import type { ImageMetadata } from 'astro';
import type { Lang } from '../../content/types';

const files = import.meta.glob<ImageMetadata>(['../../assets/nuxxo/*.webp', '../../assets/nuxxo/en/*.webp'], {
  eager: true,
  import: 'default',
});

/** A capture by file name; where there is no English one, the Spanish one will do. */
export function capturesFor(lang: Lang): (name: string) => ImageMetadata {
  return (name) => {
    const own = lang === 'en' ? files[`../../assets/nuxxo/en/${name}.webp`] : undefined;
    const image = own ?? files[`../../assets/nuxxo/${name}.webp`];
    if (!image) throw new Error(`Missing capture: ${name}`);
    return image;
  };
}

/**
 * Attributes of a capture that enters at story time `at`: the first one is requested on opening, the rest as
 * they get close (scripts/scene/screen-timeline.ts).
 */
export const lazyImage = (image: ImageMetadata, at: number) => ({
  ...(at === 0
    ? { src: image.src, loading: 'lazy' as const, fetchpriority: 'high' as const }
    : { 'data-src': image.src }),
  width: image.width,
  height: image.height,
  decoding: 'async' as const,
  alt: '',
});
