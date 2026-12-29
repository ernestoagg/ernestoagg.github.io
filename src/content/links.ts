/** Addresses the site links to. Their visible labels live in es.ts and en.ts. */
import type { Lang } from './types';

export const EMAIL = 'garciagonzalezernestoa@gmail.com';
export const GITHUB_URL = 'https://github.com/ernestoagg';

export const NUXXO_STORES = {
  appStore: 'https://apps.apple.com/app/id6756896171',
  googlePlay: 'https://play.google.com/store/apps/details?id=com.nuxo.app',
};

export const TIMEGEN_STORES: Record<Lang, { timegen: string; inure: string }> = {
  es: {
    timegen: 'https://apps.apple.com/es/app/timegen-control-horario-gps/id6479860764',
    inure: 'https://apps.apple.com/es/app/inure/id6757167097',
  },
  en: {
    timegen: 'https://apps.apple.com/us/app/timegen-gps-time-clock/id6479860764',
    inure: 'https://apps.apple.com/us/app/inure/id6757167097',
  },
};

export const NIDO_URL: Record<Lang, string> = { es: 'https://nidocuba.com', en: 'https://nidocuba.com/en' };
