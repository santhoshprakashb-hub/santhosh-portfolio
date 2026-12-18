import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { profile } from '../data'
import { useScene, range, eOut } from '../engine/hooks'
import { Magnetic, Roll } from '../components/Chrome'
import { scrollToId } from '../engine/director'

/* Giant name that sits BEHIND the portrait (depth sandwich). */
export function HeroBack() {
  const root = useRef<HTMLDivElement>(null)
  const letters = useRef<HTMLSpanElement[]>([])
  useEffect(() => {
    gsap.set(letters.current, { yPercent: 115, rotateX: -80 })
    // after the particle film the letters are already "there": they appear in place
    // as the particles dissolve; without the film they rise in.
    const go = (e: Event) => {
      if ((e as CustomEvent).detail?.handoff) gsap.set(letters.current, { yPercent: 0, rotateX: 0 })
      else gsap.to(letters.current, { yPercent: 0, rotateX: 0, duration: 1.6, ease: 'expo.out', stagger: 0.07 })
    }
    window.addEventListener('intro', go, { once: true })
    return () => window.removeEventListener('intro', go)
  }, [])
  useScene('hero', ({ p, exit }) => {
    const el = root.current!
    el.style.opacity = String(1 - range(exit, 0.04, 0.34))
    letters.current.forEach((l, i) => {
      // the name settles downward, away from the nav, and the letters fall
      // away in a stagger on exit, so nothing ever climbs into the header
      l.style.translate = `0 ${p * 2 + exit * 7 * (0.6 + i * 0.07)}vh`
    })
    el.style.visibility = exit >= 1 ? 'hidden' : 'visible'
  })
  return (
    <div className="hero-back" ref={root}>
      <div className="giant" aria-hidden>
        {profile.giant.split('').map((c, i) => (
          <span key={i} className={'g-wrap' + (c === ' ' ? ' g-sp' : '')}>
            <span ref={(e) => { if (e) letters.current[i] = e }}>{c}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

export default function Hero() {
  const copy = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const c = copy.current!
    const items = c.querySelectorAll('.rv')
    gsap.set(items, { yPercent: 110 })
    gsap.set(c.querySelectorAll('.fade'), { opacity: 0, y: 24 })
    const go = () => {
      gsap.to(items, { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: 0.08, delay: 0.25 })
      gsap.to(c.querySelectorAll('.fade'), { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1, delay: 0.6 })
    }
    window.addEventListener('intro', go, { once: true })
    return () => window.removeEventListener('intro', go)
  }, [])

  useScene('hero', ({ p, exit }) => {
    const c = copy.current!
    // responds from the first scroll: the copy sinks slightly (faster than the
    // name, so the gap only grows) while the portrait leans in. On exit it is
    // held in place (exit is measured in viewport heights) and dissolves while
    // About rises, so it never slides up into the name or the header
    c.style.transform = `translate3d(0,${p * 3 + exit * 100 + exit * 6}vh,0)`
    c.style.opacity = String(1 - range(exit, 0, 0.3))
    // a soft red sweep runs under the description as you scroll
    const g = eOut(range(p, 0.0, 0.7))
    c.style.setProperty('--look', String(g))
  })

  return (
    <section id="hero" className="scene" style={{ height: '165vh' }}>
      <div className="sticky">
        <div className="hero-copy" ref={copy}>
          <p className="hero-hi">
            <span className="mask"><span className="rv">Hi, I’m <b>{profile.full}</b> —</span></span>
          </p>
          <h1 className="hero-title">
            <span className="sr-only">{profile.full}, </span>
            <span className="mask"><span className="rv">{profile.role[0]}</span></span>
            <span className="mask"><span className="rv red">{profile.role[1]}</span></span>
          </h1>
          <p className="hero-headline mono fade">{profile.headline}</p>
          <p className="hero-desc fade">
            <span className="hl">{profile.tagline}</span>
          </p>
          <p className="hero-open mono fade"><span className="pulse" /> {profile.open}</p>
          <div className="hero-cta fade">
            <Magnetic>
              <button className="btn btn-red" data-cursor="Go" onClick={() => scrollToId('work')}>
                <span className="btn-fill" />
                <Roll>See my work</Roll>
                <span className="btn-arrow">↘</span>
              </button>
            </Magnetic>
            <Magnetic>
              <a className="btn btn-line" href={profile.resume} target="_blank" rel="noreferrer" data-cursor="PDF">
                <span className="btn-fill" />
                <Roll>Download CV</Roll>
              </a>
            </Magnetic>
          </div>
        </div>

      </div>
    </section>
  )
}
