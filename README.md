# Portfolio

**Live site:** https://ernestoagg.github.io

Personal portfolio of Ernesto García González: a 70 mm film strip drawn with WebGL2, without any 3D or animation library. Static site built with Astro and strict TypeScript. Spanish at `/`, English at `/en/`.

Each frame of the strip opens a scene (Nuxxo, Plataforma ACM, Nido, TimeGen and Inure, experience and contact) whose animation is driven by scroll. Every scene has its own `#id` address. Without JavaScript or WebGL2 the same content is shown as a plain list, and `prefers-reduced-motion` is respected.

## Commands

```sh
npm install
npm run dev      # local dev server
npm run check    # astro check (types)
npm run build    # static output in dist/
npm run preview  # serve the build
```

Requires Node 22.12 or newer. The scripts disable Astro telemetry.

## Structure

- `src/pages/` — `/` and `/en/`; both render the same component.
- `src/content/carrete.ts` — all copy, in both languages. A key missing in one of them is a type error.
- `src/components/carrete/` — the page (`Carrete.astro`) and one component per scene.
- `src/scripts/carrete/` — the strip (WebGL2 and shaders), its motion, and the scroll timeline of each scene.
- `src/styles/` — the strip and scene styles.
- `src/assets/carrete/` — photos, screenshots and maps used by the site. `scripts/preparar-carrete.mjs` regenerates them from an external folder of sources that is not included in this repository.
- `public/` — favicon, CV PDFs, social cards, `robots.txt` and `sitemap.xml` (written by hand: update it if a page is added).

## Social cards

`public/og-es.jpg` and `public/og-en.jpg` (1200×630 JPEG) are captures of the opening shot of each language (photo, gradient, name and tagline, without the header or the hint). Recapture them if the photo, the name or the tagline changes.

## Deployment

`.github/workflows/deploy.yml` checks and builds the site and publishes `dist/` to GitHub Pages at https://ernestoagg.github.io. It runs on every push to `main` and can also be started manually (`workflow_dispatch`). The repository's Pages source must be set to GitHub Actions.

## Credits

Sources and licenses of photos, maps and fonts are listed in [CREDITS.md](CREDITS.md).
