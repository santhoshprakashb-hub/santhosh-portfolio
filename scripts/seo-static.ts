import type { Plugin } from 'vite'
import { profile, about, projects, chapters, stack, leadership, proof } from '../src/data.ts'

/*
 * Build-time SEO: AI crawlers mostly don't run JavaScript, so the home page
 * ships a plain-HTML copy of its content inside #root (React replaces it on
 * load, behind the boot screen), plus an llms.txt built from the same data.
 */
const SITE = 'https://santhoshb.com/'
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const ul = (xs: string[]) => `<ul>${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`

function staticHtml() {
  const work = projects
    .map((p) => `<article><h3><a href="${p.link}">${esc(p.name)}</a></h3><p>${esc(p.kind)}. ${esc(p.desc)}</p><p>${esc(p.fig)} ${esc(p.figLabel)}. ${esc(p.tech.join(', '))}.</p></article>`)
    .join('')
  const xp = [...chapters]
    .reverse()
    .map((c) => `<article><h3>${esc(c.role)}, ${esc(c.org)}</h3><p>${esc(c.years)} · ${esc(c.place)}</p>${ul(c.points)}${
      c.projects ? ul(c.projects.map((p) => `${p.name} (${p.when}): ${p.text}`)) : ''}</article>`)
    .join('')
  const st = stack.map((g) => `<h3>${esc(g.k)}</h3><p>${esc(g.v.join(', '))}</p>`).join('')
  return `<div class="seo-static">
<header><h1>${esc(profile.full)}, ${esc(profile.role.join(' ').replace(/\.$/, ''))}</h1><p>${esc(profile.headline)}</p><p>${esc(profile.tagline)}</p><p>${esc(profile.open)}</p></header>
<section><h2>About</h2><p>${esc(about.manifesto)}</p>${ul(about.stats.map((s) => `${s.value}${s.suffix} ${s.label}`))}</section>
<section><h2>Selected work</h2>${work}</section>
<section><h2>Experience</h2>${xp}</section>
<section><h2>Stack</h2>${st}<h3>How I lead</h3>${ul(leadership)}</section>
<section><h2>Decisions and proof</h2>${ul(proof.map((p) => `${p.n}${p.s} ${p.label}`))}</section>
<section><h2>Contact</h2><p>Email <a href="mailto:${profile.email}">${profile.email}</a> · <a href="${profile.linkedin}">LinkedIn</a> · <a href="${profile.github}">GitHub</a> · <a href="${profile.resume}">CV (PDF)</a> · ${esc(profile.location)}</p></section>
</div>`
}

function llms() {
  return `# ${profile.full}

> ${profile.role.join(' ').replace(/\.$/, '')} in ${profile.location}. ${profile.tagline}

${profile.open}

## Case studies

${projects.map((p) => `- [${p.name}](${SITE}${p.link}): ${p.kind}. ${p.desc}`).join('\n')}

## Experience

${[...chapters].reverse().map((c) => `- ${c.role}, ${c.org} (${c.years}, ${c.place})`).join('\n')}

## Stack

${stack.map((g) => `- ${g.k}: ${g.v.join(', ')}`).join('\n')}

## Contact

- Email: ${profile.email}
- LinkedIn: ${profile.linkedin}
- GitHub: ${profile.github}
- CV (PDF): ${SITE}${profile.resume}
`
}

export default function seoStatic(): Plugin {
  return {
    name: 'seo-static',
    transformIndexHtml: (html) => html.replace('<div id="root"></div>', `<div id="root">${staticHtml()}</div>`),
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'llms.txt', source: llms() })
    },
  }
}
