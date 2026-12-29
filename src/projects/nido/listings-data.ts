/** The sample listings of the mock-up: photo and prices here, words in content. */
import house1b from '../../assets/nido/house-1-b.jpg';
import house1d from '../../assets/nido/house-1-d.jpg';
import house1 from '../../assets/nido/house-1.jpg';
import house2 from '../../assets/nido/house-2.jpg';
import house3 from '../../assets/nido/house-3.jpg';
import house4 from '../../assets/nido/house-4.jpg';
import photo from '../../assets/nido/photo.jpg';
import type { ImageMetadata } from 'astro';
import type { PortfolioContent } from '../../content/types';

const OFFERS = [
  { photo: house1, usd: 'USD 42,000', cup: '≈ 40.7 M CUP' },
  { photo: house2, usd: 'USD 28,500', cup: '≈ 27.6 M CUP' },
  { photo: house3, usd: 'USD 19,000', cup: '≈ 18.4 M CUP' },
  { photo: photo, usd: 'USD 55,000', cup: '≈ 53.4 M CUP' },
  { photo: house4, usd: 'USD 65,000', cup: '≈ 63.1 M CUP' },
] as const;

/** the other photos of the first listing's gallery */
export const GALLERY_EXTRAS = [house1b, house1d];

export interface Listing {
  photo: ImageMetadata;
  usd: string;
  cup: string;
  title: string;
  area: string;
  details: string;
}

export const listings = (words: PortfolioContent['nido']['web']): Listing[] =>
  words.listings.map((listing, i) => ({ ...listing, ...OFFERS[i]! }));

/** The one that gets opened: its page is the listing view. */
export const featuredListing = (words: PortfolioContent['nido']['web']): Listing => ({
  ...OFFERS[0],
  ...words.listings[0],
});

/** Attributes of the listing photos at card size. */
export const CARD_PHOTO = {
  widths: [480, 800],
  sizes: '360px',
  width: 800,
  loading: 'lazy' as const,
  alt: '',
};
