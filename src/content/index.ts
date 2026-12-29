/** All the copy of the site, by language. */
import { en } from './en';
import { es } from './es';
import type { Lang, PortfolioContent } from './types';

export const content: Readonly<Record<Lang, PortfolioContent>> = { es, en };
