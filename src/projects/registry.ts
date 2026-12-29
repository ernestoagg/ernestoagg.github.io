/** The frames of the strip, in order. A new project adds its line here and in scenes.ts. */
import type { ImageMetadata } from 'astro';
import acmPhoto from '../assets/acm/photo.jpg';
import contactPhoto from '../assets/contact/photo.jpg';
import infraestudioPhoto from '../assets/infraestudio/photo.jpg';
import titlePhoto from '../assets/intro/photo.jpg';
import nidoPhoto from '../assets/nido/photo.jpg';
import nuxxoPhoto from '../assets/nuxxo/photo.jpg';
import timegenPhoto from '../assets/timegen/photo.jpg';
import type { Lang, PortfolioContent } from '../content/types';
import Acm from './acm/Acm.astro';
import Contact from './contact/Contact.astro';
import Infraestudio from './infraestudio/Infraestudio.astro';
import Nido from './nido/Nido.astro';
import Nuxxo from './nuxxo/Nuxxo.astro';
import Timegen from './timegen/Timegen.astro';

/** A project's .astro: its dialog, or plain text with `staticOnly`. */
type SceneComponent = (props: { lang: Lang; staticOnly?: boolean }) => unknown;

interface Project {
  /** public address (#id), so it does not change */
  id: string;
  photo: ImageMetadata;
  Scene: SceneComponent;
  name: (content: PortfolioContent) => string;
  tagline: (content: PortfolioContent) => string;
  /** text of the view link, when it is not the usual one */
  viewLabel?: (content: PortfolioContent) => string;
}

const PROJECTS = [
  { id: 'nuxxo', photo: nuxxoPhoto, Scene: Nuxxo, name: () => 'Nuxxo', tagline: (c) => c.nuxxo.tagline },
  { id: 'acm', photo: acmPhoto, Scene: Acm, name: (c) => c.acm.name, tagline: (c) => c.acm.tagline },
  { id: 'nido', photo: nidoPhoto, Scene: Nido, name: () => 'Nido', tagline: (c) => c.nido.tagline },
  {
    id: 'infraestudio',
    photo: infraestudioPhoto,
    Scene: Infraestudio,
    name: (c) => c.infraestudio.name,
    tagline: (c) => c.infraestudio.tagline,
  },
  {
    id: 'timegen',
    photo: timegenPhoto,
    Scene: Timegen,
    name: (c) => c.timegen.name,
    tagline: (c) => c.timegen.tagline,
  },
  {
    id: 'contacto',
    photo: contactPhoto,
    Scene: Contact,
    name: (c) => c.contacto.name,
    tagline: () => '',
    viewLabel: (c) => c.strip.viewExperience,
  },
] as const satisfies readonly Project[];

export type SceneId = (typeof PROJECTS)[number]['id'];

export interface Frame {
  id: SceneId | 'title';
  photo: ImageMetadata;
  name: string;
  tagline: string;
  viewLabel: string | undefined;
  /** none on the title frame */
  Scene: SceneComponent | undefined;
}

/** The title frame followed by the projects, with their texts in one language. */
export function framesFor(content: PortfolioContent): Frame[] {
  const title: Frame = {
    id: 'title',
    photo: titlePhoto,
    name: content.name,
    tagline: content.strip.tagline,
    viewLabel: undefined,
    Scene: undefined,
  };
  return [
    title,
    ...PROJECTS.map((p: Project & { id: SceneId }) => ({
      id: p.id,
      photo: p.photo,
      Scene: p.Scene,
      name: p.name(content),
      tagline: p.tagline(content),
      viewLabel: p.viewLabel?.(content),
    })),
  ];
}
