import { useEffect, useState } from 'react'
import { startDirector, lenis } from './engine/director'
import { loadFrames } from './engine/frames'
import Stage from './components/Stage'
import { Cursor, Hud } from './components/Chrome'
import Preloader from './components/Preloader'
import Hero, { HeroBack } from './scenes/Hero'
import About, { AboutBack } from './scenes/About'
import Work, { WorkBack } from './scenes/Work'
import Experience from './scenes/Experience'
import Stack from './scenes/Stack'
import Skills, { SkillsBack, SkillsFront } from './scenes/Skills'
import Proof from './scenes/Proof'
import Contact, { ContactBack } from './scenes/Contact'

export default function App() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    startDirector()
    // Real progress: the three typefaces, the portrait cut-out and the page itself.
    const parts = { fonts: 0, frames: 0, page: document.readyState === 'complete' ? 1 : 0 }
    const push = () => setProgress(parts.fonts * 0.4 + parts.frames * 0.4 + parts.page * 0.2)
    const faces = ['400 100px Anton', '400 16px "Inter Tight Variable"', '400 12px "JetBrains Mono"']
    let nf = 0
    faces.forEach((f) => {
      const done = () => { nf++; parts.fonts = nf / faces.length; push() }
      ;(document.fonts ? document.fonts.load(f) : Promise.resolve()).then(done, done)
    })
    loadFrames((v) => { parts.frames = v; push() })
    const onLoad = () => { parts.page = 1; push() }
    if (!parts.page) window.addEventListener('load', onLoad, { once: true })
    // never hang on a slow third party: after 8 s count everything as arrived
    const cap = setTimeout(() => { parts.fonts = parts.frames = parts.page = 1; push() }, 8000)
    push()
    return () => { clearTimeout(cap); window.removeEventListener('load', onLoad) }
  }, [])

  const intro = (handoff: boolean) => {
    // the film always hands off to the top of the page, whatever the browser restored
    window.scrollTo(0, 0)
    lenis?.scrollTo(0, { immediate: true, force: true })
    window.dispatchEvent(new CustomEvent('intro', { detail: { handoff } }))
    lenis?.start()
  }

  return (
    <>
      {/* z0 — paper + things that live BEHIND the person */}
      <div className="layer-back" aria-hidden>
        <AboutBack />
        <WorkBack />
        <ContactBack />
        <SkillsBack />
        <HeroBack />
      </div>

      {/* z1 — the person, scroll-scrubbed */}
      <Stage />

      {/* z2 — things that float IN FRONT of the person */}
      <div className="layer-front" aria-hidden>
        <SkillsFront />
      </div>

      {/* z3 — content */}
      <main>
        <Hero />
        <About />
        <Work />
        <Experience />
        <Skills />
        <Stack />
        <Proof />
        <Contact />
      </main>

      <Hud />
      <Cursor />
      <Preloader progress={progress} onIntro={intro} />
    </>
  )
}
