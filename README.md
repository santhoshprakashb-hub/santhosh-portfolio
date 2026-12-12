# Santhosh B — Engineering Portfolio

A static portfolio site. No build step, no dependencies, no framework — plain HTML, CSS
and JavaScript, so it deploys anywhere that serves files.

```
index.html              the whole page
assets/css/styles.css   all styling (design tokens at the top of the file)
assets/js/main.js       theme toggle, project filters, scroll-spy nav, copy-to-clipboard
assets/img/santhosh.jpg portrait (720×900); santhosh.webp is the same image, served first
assets/img/og-card.png  1200×630 link-preview card for LinkedIn, WhatsApp, Slack
assets/Santhosh_B_Technical_Lead_Resume.pdf   linked from the "Download CV" button
.nojekyll               tells GitHub Pages to serve the files as-is
```

---

## Publish it on GitHub Pages

### Option A — your main personal site (recommended)

Gives you `https://<username>.github.io`.

1. On GitHub, create a **public** repository named exactly `<your-username>.github.io`.
2. Upload everything in this folder to the repository root — `index.html` must sit at the
   top level, not inside a subfolder. Either drag the files into GitHub's web uploader, or:

   ```bash
   git init
   git add .
   git commit -m "Portfolio site"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-username>.github.io.git
   git push -u origin main
   ```
3. Go to **Settings → Pages**. Under *Build and deployment*, set **Source** to
   *Deploy from a branch*, branch `main`, folder `/ (root)`. Save.
4. Wait a minute or two, then open `https://<your-username>.github.io`.

### Option B — a project repo

Gives you `https://<your-username>.github.io/portfolio`.

Same steps, but name the repo whatever you like (e.g. `portfolio`). All asset paths in
`index.html` are relative, so it works at a subpath without changes.

### Custom domain

If you own a domain, add a file named `CNAME` at the repo root containing just the
hostname (e.g. `santhoshb.dev`), then set it under **Settings → Pages → Custom domain**
and point a CNAME DNS record at `<your-username>.github.io`.

---

## Editing the site

**Content** lives in `index.html` as plain, readable HTML. Each project is one
`<article class="proj">` block containing a title row, a three-cell spec strip, a
description, a `<ul class="build">` of what you built, and a row of `<span class="chip">`
technologies. Copy an existing block to add a project.

**Filters**: each project has a `data-cat` attribute (`ai`, `cloud`, `saas`, `frontend`,
space-separated for more than one). The filter buttons at the top of the Selected Work
section read that attribute — add a category to a project and it appears under that filter
with no JavaScript changes.

**Colours and type** are CSS custom properties in the `:root` block at the top of
`styles.css`. Change `--accent` once and the whole site follows. The palette is defined
three times — once for light, once under `prefers-color-scheme: dark`, once under
`[data-theme="dark"]` — so the manual toggle wins in both directions. If you change a
colour, change it in all three places.

**Fonts** are Archivo, Public Sans and IBM Plex Mono, loaded from Google Fonts. Every
declaration has a system fallback, so the page stays readable if the font request fails.

---

## Content status

Real figures throughout: team of 12; 100 institutions and 139,485 students on netKampuss;
128 tenants and 300,000 VMs on Cloudmatiq; 8 services (atBooks) and 14 APIs (Esko) from the
two monolith decompositions; 10,000+ requests during the Alphanow UAE pilot.

- **Alphanow** is read-only (balances, transaction history, service questions) and the
  10,000+ requests were a **pilot** against sample APIs the bank provided.
- **SAARC CI** was GitHub Actions from the start — GitLab runners belong to Esko only.
- **SAARC API performance** is described by mechanism (Redis server cache, RxJS
  `shareReplay` in the client), not by a number. Add a measured before/after when you have one.
- The **SAARC platform** card merges the former Legacy Modernisation, netKampuss and COE cards.
- The **Decisions** section (ADR 01–03) states reasoning in your voice — reread it and
  adjust anything that isn't how the call was actually made.

The CV PDF is a separate file: keep its wording in step with the page (it still mentions
GitLab runners at SAARC and a "UAE bank deployment").

Nothing here is a placeholder. If a figure changes, the places to edit are the stats strip
in the hero, the `.spec` row of the relevant project card, and the matching bullet.

## Motion

All animation is added by JavaScript on top of a page that is already complete and
readable without it. Turn JS off and nothing is hidden; set "reduce motion" in your OS and
every animation is skipped rather than merely shortened.

- **Hero** elements rise in on load (pure CSS, always completes — never left mid-state).
- **Scroll reveals** for sections below the fold. Driven by a *sweep* over a shrinking
  list, not an IntersectionObserver: an element whose top has passed the fold is revealed,
  so nothing can be stranded invisible by a fast scroll, a resize, or a missed callback.
  The listener detaches once the list empties.
- **Diagrams draw themselves** the first time they come into view — nodes fade in, then
  arrows trace along their paths (`pathLength="1"` with an animated `stroke-dashoffset`).
  The accent path then carries a slow dash flow to show direction of travel.
- **Stat counters** count up from zero. The real figure is in the HTML; JS only animates
  toward it, so the correct number shows if the script never runs.
- **Scroll progress bar** at the top, plus hover lift on project cards, accent on chip
  hover, and a sliding indent on the active nav item.

## Technical notes

- Responsive from 320px up; the left index rail appears at 1080px and above, and below that
  a sticky bar carries a sideways-scrolling row of section links. Verified at 320–1920px in
  both themes: no horizontal page overflow, no text under 12px, no console errors.
- On phones, project cards collapse to a preview with a "Show details" toggle (added by JS,
  so everything shows without it), and diagrams keep a legible width and pan sideways.
- Text colours meet WCAG AA (4.5:1) on every background in both themes.
- A saved theme is applied by an inline script in `<head>`, so there is no flash on load.
- Respects `prefers-reduced-motion` — motion is skipped, not just shortened.
- Theme choice persists in `localStorage`; every access is wrapped in `try/catch` so the
  page still works where storage is blocked.
- No tracking, no analytics, no cookies, no external requests except the Google Fonts
  stylesheet.
- Open Graph, Twitter card, canonical and JSON-LD `Person` tags use absolute URLs on
  `https://santhoshb.com/` (the custom domain, set by the `CNAME` file). If the domain
  changes, update `CNAME` and search-and-replace that base URL in `index.html`.
- Three architecture diagrams (SAARC platform, Conversational Banking, Cloudmatiq) share
  arrowhead markers defined once at the top of `<body>`, so filtering cards never breaks
  them. They are hand-authored inline
  SVG in `index.html`, laid out on a strict coordinate grid: fixed column bands, uniform
  row heights, equal gutters, and every connector either axis-aligned or a clean diagonal
  between box edge-centres. Labels sit in the gutters, never across a line. They use
  `currentColor` for structure and the accent token for the highlighted path, so they
  re-theme with the page. No image files, no diagram library.
