# santhoshb.com — Santhosh B, Technical Lead

A scroll-driven, red-and-white portfolio. It opens with a WebGL particle film: points fly in from
depth and assemble the hero portrait and name in step with the real loading progress, then dissolve
into the real page at the same pixels. Sections slide in front of and behind the hero, with a red
"blade" wiping between scenes. Vite + React + TypeScript, GSAP and Lenis; WebGL for the loader,
canvas 2D for the portrait, CSS for the 3D.

Served by GitHub Pages at https://santhoshb.com. Every push to `main` builds the site and
publishes `dist/` (see `.github/workflows/deploy.yml`). `public/CNAME` keeps the custom domain.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build → dist/
npm run preview    # serve dist/ locally
```

## Edit content

Everything on the home page (name, tagline, stats, projects, career chapters, the full technical
profile, leadership, decisions, contact) lives in `src/data.ts`, taken from the résumé.

## Sections

Hero · About (intro clip, played once) · Work (3 case studies) · Experience (journey: a large
outlined year behind the chapter image, rolling to each milestone with a blade wipe) · Toolkit (orbit) · Stack (all seven
résumé skill groups + how I lead) · Decisions (numbers + ring) · Contact. 

## Media

Each original image is used once on the page.

- `public/frames/still-*.webp`: the colour portrait cut-out, hero only (also sampled by the loader).
- `public/media/intro-once.mp4`: the first 1.5 s of the white-shirt video (forward only, 93 KB,
  no audio). Nothing after 1.5 s is in the file. It plays once per page load when About is revealed,
  never loops or replays, and holds its last frame. Poster `intro-poster.webp`; reduced motion
  shows the last frame `intro-end.webp` and never plays.
- `public/chapters/*.webp`: one illustration per Experience chapter, plus the Stack section.
- The transition video is not used: its frames duplicate the chapter illustrations.

## Loading sequence

`src/components/Preloader.tsx` (mode logic in `introMode.ts`). Progress = fonts (40%) + portrait
bytes, streamed (40%) + page load (20%). The counter only moves forward, and particles are only
released as that share has really arrived, so 100 is never shown early. After 100 a light sweep
crosses the image, then the dark background fades and the points dissolve into the real hero.

- First visit in a tab session: full film. Reload in the same session (sessionStorage
  `sb-intro-seen`): the same film, faster.
- Reduced motion, Save-Data or no usable WebGL: a short static fade.
- A click or key press speeds it up; scrolling does nothing until the page is ready.
- Testing: add `?intro=full`, `?intro=short` or `?intro=static` to the URL.

## Pages

| Path | What it is |
|---|---|
| `/` | Home: Hero, About, Work, Journey, Toolkit, Decisions, Contact (`src/scenes/*`) |
| `/work/netkampuss/`, `/work/alphanow/`, `/work/cloudmatiq/` | Case studies: static HTML in `public/work/`, styled by `public/case/case.css` |
| `/404.html` | GitHub Pages "not found" page |

## The motion: placeholder now, video later

Right now `public/frames/` holds a single cut-out of my portrait (`still-lg.webp`,
`still-sm.webp`), so every scene shows the same pose. To get the full effect:

1. Make a ~10 s AI video from my photo: plain white background, waist-up, 4 shots of ~2.5 s:
   turn to look screen-left · sit on a chair · type on a laptop at a desk · stand and smile.
2. `pip install rembg onnxruntime pillow numpy scipy` (and have ffmpeg on PATH).
3. `python scripts/cut_frames.py path/to/video.mp4`

The script cuts every frame out, finds the 4 shots, writes `public/frames/{lg,sm}/fNNN.webp`
and `manifest.json`, and removes the placeholder. The scenes re-map to the new shots on load
(`applyShots` in `src/engine/director.ts`), so nothing else needs changing.

## How it works

- `src/engine/director.ts` – Lenis smooth scroll + one rAF loop; maps scroll to a frame per
  scene and which pose plays where (`SCENES`: frames, screen position, size).
- `src/engine/frames.ts` – progressive frame loader (or the single still).
- `src/components/Stage.tsx` – canvas renderer and the blade wipe between shots.
- `src/scenes/*` – one file per section; some have a `…Back` layer that sits behind the person.
  Scenes with `hide: true` in `SCENES` (About, Experience, Stack) don't draw the portrait.

The previous blueprint-and-marigold site is in `_legacy/` for reference and in git history.
