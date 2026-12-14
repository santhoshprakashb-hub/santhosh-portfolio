# santhoshb.com — Santhosh B, Technical Lead

A static, single-page portfolio. No build step and no package install: plain HTML, CSS and
JavaScript, with Three.js and the fonts hosted in the repo. Served by GitHub Pages at
https://santhoshb.com (custom domain set by `CNAME`).

## Design: "Drafting table"

The page is styled as an architectural drawing sheet. Warm paper, ink-black type and one
signal orange (`#FF4A1C` for fills, `#B5310D` for text on paper). Headlines are set in
Instrument Serif, reading text in Inter Tight, and annotations in JetBrains Mono.

The hero is a working 3D **architect's model of the netKampuss platform**:

- 100 white columns, one for each institution on the platform, standing on four PostgreSQL
  shards. Column heights are decorative and carry no data.
- A glass plane above them is the tenant-aware API, with the tenant-context core in the middle.
- A wireframe octahedron above the plane is the AI assistant, tethered to the API. It can only
  reach the data through the API, which matches ADR 03.
- Orange request packets rise from a tenant, cross the API and drop through the core.
- On load, one grey block (the decade-old PHP/.NET suite) splits into the 100 tenant columns.
- The hero is pinned while you scroll through three steps (tenancy, the API, the AI layer).
  The camera moves to each layer, only that layer's labels show, and in the AI step a drafted
  change turns orange, then green once a person approves it. Mouse users can drag to turn it.
  `STOPS` in `site.js` sets where each step starts; `STOPS` and `EMPH` in `hero3d.js` set what
  the camera and the highlighting do.

## Files

```
index.html                    the whole page, content in plain readable HTML
404.html                      GitHub Pages "not found" page
robots.txt, sitemap.xml       search engines
assets/css/site.css           all styling; design tokens in :root at the top
assets/js/site.js             nav, the hero's scroll steps, tabs, toolbox, Ctrl K menu, copy email
assets/js/hero3d.bundle.js    what the page loads: the 3D model and Three.js in one classic script
assets/js/hero3d.js           source of the model (edit this, then rebuild the bundle)
assets/js/vendor/three.module.min.js   Three.js r170 source for the rebuild, MIT licence
assets/fonts/                 self-hosted woff2 (Instrument Serif, Inter Tight, JetBrains Mono; SIL OFL)
assets/img/hero-poster.webp   still of the model, shown before WebGL starts or where it's unavailable
assets/img/og-card.png        1200×630 link preview for LinkedIn, WhatsApp, Slack
assets/img/santhosh-*.webp|jpg  portrait, 600 and 1000 wide
assets/Santhosh_B_Technical_Lead_Resume.pdf
```

## Editing content

- **Hero**: the copy, the three steps (`.beat`) and the project index (`.index`) are plain HTML.
- **Case studies**: each `<article class="case">` opens with one large figure (`.case-fig`), then
  a brief (problem / what I did), a `.nums` outcome grid, a diagram, a `<details>` full case
  study and a "Built with" line. Keep each figure on the page once.
- **Experience** is a revision table (`.revs`), one row per role.
- **Decisions**: one tab button and one `role="tabpanel"` per ADR, with matching ids.
- **Toolbox**: every chip has `data-p` listing the projects it shipped in
  (`saarc alpha cloud optimal esko qehnelo atbooks lab`). The readout builds itself from that.
  The project names and links are in `PROJ` in `site.js`.
- **Command menu** entries are the `ITEMS` list in `site.js`.

## Behaviour and fallbacks

- **No JavaScript**: same as reduced motion, with the poster in place of the model; all four
  decisions are shown and nothing is hidden.
- **No WebGL** (old devices, some locked-down browsers): the poster image stays, and the
  3D module is never downloaded.
- **Reduced motion**: the hero is not pinned; the three steps show as a list under one still
  frame of the model, and diagram animation is off.
- **Performance**: the model pauses when it's off screen or the tab is hidden, caps pixel
  ratio at 1.5 on touch devices, and drops to lower resolution and harder shadows if the first
  two seconds run slow. The portrait and project images lazy-load.
- **Accessibility**: skip link, one `h1` and one `h2` per section, keyboard tabs with arrow
  keys, a focus-trapped mobile menu and command menu, visible focus rings, and text contrast
  at WCAG AA throughout. The model has a text description on its container.

## Editing the 3D model

`hero3d.bundle.js` is a classic script rather than an ES module, so the model also runs when
`index.html` is opened straight from the folder. After changing `hero3d.js`, rebuild it with:

```
npx esbuild assets/js/hero3d.js --bundle --format=iife --minify --target=es2019 --outfile=assets/js/hero3d.bundle.js
```

## Previewing locally

Opening `index.html` from the folder works, but browsers block local font files on `file://`,
so the page falls back to system fonts there. To see it exactly as it will look live, serve the
folder, for example with `npx serve .` or VS Code's Live Server, and open the address it prints.

## Cache versions

GitHub Pages lets browsers keep files for 10 minutes. `index.html` loads `site.css`, `site.js`
and `hero3d.bundle.js` with `?v=3`: raise that number whenever you change any of them, so a
returning visitor never gets the new page with an old stylesheet.

## Publishing

Commit and push to `main`; GitHub Pages serves the repo root. Nothing to build.
