# Portfolio

**Live site:** https://ernestoagg.github.io

Personal portfolio of Ernesto García González: a 70 mm film strip drawn with WebGL2, without any 3D or animation library. Static site built with Astro and strict TypeScript. Spanish at `/`, English at `/en/`.

Each frame of the strip opens a scene (Nuxxo, Plataforma ACM, Nido, TimeGen and Inure, experience and contact) whose animation is driven by scroll. Every scene has its own `#id` address. Without JavaScript or WebGL2 the same content is shown as a plain list, and `prefers-reduced-motion` is respected.

## Commands

```sh
npm install
npm run dev      # local dev server
npm run check    # astro check (types)
npm run format   # Prettier over the whole project
npm run build    # static output in dist/
npm run preview  # serve the build
```

Requires Node 22.12 or newer. The scripts disable Astro telemetry.

## Architecture

```
src/
  pages/        /, /en/ and 404: thin, they only choose a component and a language
  layouts/      <html> and <head>
  content/      every visible text (es.ts, en.ts; a missing key is a type error) and external links
  components/   what every page and scene shares: strip, intro, scene dialog, devices, captions
  projects/     one folder per frame: markup, scroll scene, storyboard and styles
    registry.ts   the frames of the strip, in order
    scenes.ts     id -> scene factory, for the browser
  scripts/
    main.ts       wires everything; falls back to the static list if it fails
    strip/        input modules and the loop that moves the film
    motion/       spring and gesture physics, with their constants
    film/         WebGL2 drawing and shaders
    intro/        the opening shot
    scene/        opening, closing and scrolling a scene
    lib/          small helpers (math, DOM, storage)
  styles/       shared styles; each project keeps its own next to it
  assets/       images and maps, one folder per project
public/         favicon, CV PDFs, social cards, robots.txt and sitemap.xml
```

**From input to pixels.** Wheel, pointer, keyboard and click modules (`scripts/strip/*-input.ts`) only translate events into calls on the `Strip`. The strip owns the animation loop: it advances the spring (`scripts/motion/`) and asks the film (`scripts/film/`) to draw at that position. History and `#id` addresses live in `strip/navigation.ts`; the strip knows nothing about them.

**Scene lifecycle.** Each scene is a `<dialog>` (`components/SceneDialog.astro`) plus a factory `(dialog) => Scene`. `scene/opening.ts` grows the frame into the dialog and closes it again. A scroll scene (`scene/scroll-scene.ts`) is given `measure()` for layout and `paint(screens, veil, still)`: what is shown is a pure function of how far the scene is scrolled, in screen heights. What scrolls is an empty layer under the stage, so that nothing on screen moves with it (Safari made the header tremble when it did); `scene/scroll-input.ts` passes on the wheel and the keys. Screenshots are decoded just ahead of the scroll (`scene/screen-timeline.ts`) and the rest are downloaded in the background (`scene/image-loader.ts`); if the scroll outruns the network, the screen waits and then catches up smoothly.

## Adding a project

1. Add its texts to `src/content/es.ts`, `en.ts` and `types.ts`.
2. Put `photo.jpg` (frame), `photo-large.jpg` and `photo-glow.jpg` (scene) in `src/assets/<id>/`.
3. Create `src/projects/<id>/` with `<Name>.astro` (a `SceneDialog`; with `staticOnly`, just its texts), `scene.ts` (a factory returning `createScrollScene(...)`), `storyboard.ts` and `styles.css`. `projects/timegen/` is the reference.
4. Add its line to `projects/registry.ts` (order, photo, name) and to `projects/scenes.ts`. The type checker reports a missing scene.
5. Add the sources of its images to `CREDITS.md`.

## Social cards

`public/og-es.jpg` and `public/og-en.jpg` (1200×630 JPEG) are captures of the opening shot of each language (photo, gradient, name and tagline, without the header or the hint). Recapture them if the photo, the name or the tagline changes.

## Deployment

`.github/workflows/deploy.yml` checks and builds the site and publishes `dist/` to GitHub Pages at https://ernestoagg.github.io. It runs on every push to `main` and can also be started manually (`workflow_dispatch`). The repository's Pages source must be set to GitHub Actions.

## Credits

Sources and licenses of photos, maps and fonts are listed in [CREDITS.md](CREDITS.md).
