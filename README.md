# santhoshb.com: Santhosh B, Technical Lead

A static portfolio: a home page and one page per case study. Visitors need no build step and
nothing to install: plain HTML, CSS and JavaScript, with Three.js and the fonts in the repo.
Served by GitHub Pages at https://santhoshb.com (custom domain set by `CNAME`).

## Design: "Blueprint and marigold"

Two surfaces alternate as you scroll: **night**, a dark blueprint grid (`#0A1A33`) for the
immersive parts (hero, work, architecture), and **paper** (`#EEF0EB`) for the parts you read
(about, decisions, expertise, lab). One accent, marigold (`#F5A524`; `#8A4F00` for text on
paper). Headlines are set in **Anybody**, a variable font whose width moves (letters widen near
the cursor and stretch with scroll speed), reading text in **IBM Plex Sans**, and the Tamil
name in **Catamaran**. All tokens are in `:root` at the top of `site.css`.

### The hero: the netKampuss platform drawn in particles

About 31,000 points of light (fewer on phones) gather out of a noise cloud into a blueprint of
the netKampuss platform:

- 100 columns, one for each institution, standing on four sharded PostgreSQL slabs. Column
  heights are decorative and carry no data.
- A plane above them is the tenant-aware API, with the core where every request resolves its
  tenant. An octahedron above that is the AI assistant, which reaches data only through the API.
- Orange packets carry requests from a tenant through the API.
- The cursor (or a finger) stirs the particles into a small vortex; they settle back.
- The hero is pinned while you scroll through three steps (tenancy, the API, the AI layer). The
  camera moves to each layer, only that layer's labels show, and in the AI step a drafted change
  turns orange, then green once a person approves it.
  `STOPS` in `site.js` sets where each step starts; `STOPS` and `EMPH` in `hero.js` set what the
  camera and the highlighting do.

### Signature interactions

- **First visit**: the Tamil name scrambles into "Santhosh B" (once per browser session).
- **Work reel**: on desktop the three projects slide sideways while the section is pinned; each
  project image ripples under a moving cursor (an SVG displacement filter).
- **Case-study pages**: the cover image is a WebGL water surface that ripples from the pointer.
  Moving between the home page and a case study uses View Transitions in browsers that support
  them, so the title and image carry across.
- **Cursor**: a liquid blob (desktop only) that labels what you are pointing at; buttons lean
  toward it; the Lab cards tilt.
- **Expertise**: a constellation linking every tool to the projects that used it.
- **Navigation**: a station rail on the right shows where you are; the full-screen menu, and
  `Ctrl K` (`⌘K`) or `/` for a command menu that jumps anywhere.

## Files

```
index.html                     home page
work/netkampuss/index.html     case studies, one folder each so the address reads /work/netkampuss/
work/alphanow/index.html
work/cloudmatiq/index.html
404.html                       GitHub Pages "not found" page
robots.txt, sitemap.xml        search engines
assets/css/site.css            all styling, home and case studies
assets/js/site.js              everything that isn't WebGL: opening, scroll steps, reel, cursor,
                               menus, tabs, constellation, copy email
assets/js/hero.bundle.js       what the home page loads: the particle hero and Three.js, one classic script
assets/js/hero.js              source of the hero (edit this, then rebuild the bundle)
assets/js/cover.bundle.js      what case studies load: the ripple cover and Three.js
assets/js/cover.js             source of the ripple cover
assets/js/vendor/three.module.min.js   Three.js r170 source for rebuilds, MIT licence
assets/fonts/                  self-hosted woff2 (Anybody, IBM Plex Sans and Mono, Catamaran; SIL OFL)
assets/img/hero-poster.webp    still of the hero, shown before WebGL starts or where it's unavailable
assets/img/*-arch.webp|jpg     architecture images for the Alphanow and Cloudmatiq covers
assets/img/netkampuss-site.*   screenshot of the live netKampuss site
assets/img/og-card.png         1200×630 link preview for LinkedIn, WhatsApp, Slack
assets/img/santhosh-*.webp|jpg portrait, 600 and 1000 wide
assets/Santhosh_B_Technical_Lead_Resume.pdf
```

## Editing content

All text is plain HTML in the four pages. The parts most likely to change:

- **Hero**: the headline (`[data-kinetic]`), the three steps (`.beat`) and the labels on the model
  (`.anno`, each with `data-anchor` naming the point it follows).
- **Case studies**: each page has a cover, overview, problem, my contribution, an architecture
  diagram (inline SVG), implementation, challenges, results and "Built with". Keep the header,
  menu and contact blocks the same on every page.
- **Experience** is a revision table (`.revs`), one row per role.
- **Decisions**: one tab button and one `role="tabpanel"` per decision, with matching ids.
- **Expertise**: every chip has `data-p` listing the projects it shipped in
  (`saarc alpha cloud optimal esko qehnelo atbooks lab`). The constellation and readout build
  themselves from that. Project names and links are in `PROJ` in `site.js`.
- **Command menu** entries are the `ITEMS` list in `site.js`.
- **Cache**: CSS and JS links end in `?v=4`. When you change one of those files, raise the number
  on every page so returning visitors get the new file.

## Behaviour and fallbacks

- **No JavaScript**: nothing is pinned or hidden; the steps and all four decisions show in full,
  and the poster stands in for the model.
- **No WebGL**: the poster and cover images stay, and the 3D bundles are never downloaded.
- **Reduced motion**: no opening, no pinning, no cursor effects; the steps show as a list under
  one still frame of the model.
- **Performance**: WebGL bundles load only after the page is usable and only where WebGL works.
  Both scenes stop drawing when off screen or when the tab is hidden, release their GPU memory
  when you leave the page, and cap pixel ratio on phones. If the first two seconds run slow, the
  hero drops to a lower resolution. Images below the fold lazy-load.
- **Accessibility**: skip link, one `h1` per page, keyboard tabs with arrow keys, focus-trapped
  menu and command menu, visible focus rings, text contrast at WCAG AA, and a text description
  of the model on its container.

## Rebuilding the WebGL bundles

The bundles are classic scripts rather than ES modules, so they also run when a page is opened
straight from the folder. After changing `hero.js` or `cover.js`:

```
npx esbuild assets/js/hero.js --bundle --format=iife --minify --target=es2019 --legal-comments=none --outfile=assets/js/hero.bundle.js
npx esbuild assets/js/cover.js --bundle --format=iife --minify --target=es2019 --legal-comments=none --outfile=assets/js/cover.bundle.js
```

Then put the Three.js licence line back at the top of each bundle:
`/*! Three.js r170 (c) 2010-2024 three.js authors, MIT licence. Bundled from assets/js/hero.js (or cover.js) with esbuild. */`

## Previewing locally

Serve the folder, for example with `npx serve .` or VS Code's Live Server, and open the address
it prints. Opening `index.html` straight from the folder works, but browsers block local fonts
and the case-study links on `file://`.

## Publishing

Commit and push to `main`; GitHub Pages serves the repo root. Nothing to build.
