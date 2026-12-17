import { useEffect, useRef } from 'react'
import { profile } from '../data'
import { useScene, range, eOut } from '../engine/hooks'
import { scrollToId, onStage, SCENES } from '../engine/director'

/* Red floods the screen from her centre; giant words sit behind her. */
export function ContactBack() {
  const flood = useRef<HTMLDivElement>(null)
  const words = useRef<HTMLDivElement>(null)
  // red background is revealed by the very same diagonal blade as the video cut
  useEffect(() => onStage((s) => {
    const el = flood.current!
    const isContact = SCENES[s.scene].id === 'contact'
    if (!isContact) { el.style.visibility = 'hidden'; return }
    el.style.visibility = 'visible'
    if (s.t <= 0.0001) { el.style.clipPath = 'none'; return }
    const skew = 0.2 * s.vh
    const e = -skew + (s.vw + skew * 2) * s.t
    el.style.clipPath = `polygon(0 0, ${e + skew}px 0, ${e - skew}px 100%, 0 100%)`
  }), [])
  useScene('contact', ({ enter, p }) => {
    const w = words.current!
    w.style.opacity = String(range(enter, 0.6, 1))
    w.style.transform = `translate3d(0,${(1 - eOut(range(enter, 0.5, 1))) * 20}vh,0) scale(${1 + p * 0.05})`
  })
  return (
    <div className="contact-back" ref={flood}>
      <div className="contact-words" ref={words} aria-hidden>
        <span>LET’S</span>
        <span>TALK</span>
      </div>
    </div>
  )
}

const YEAR = new Date().getFullYear()

export default function Contact() {
  const top = useRef<HTMLDivElement>(null)
  const cards = useRef<HTMLDivElement>(null)
  const foot = useRef<HTMLElement>(null)
  useScene('contact', ({ enter, p }) => {
    top.current!.style.opacity = String(range(enter, 0.6, 1))
    top.current!.style.transform = `translate3d(0,${(1 - eOut(range(enter, 0.6, 1))) * 8}vh,0)`
    const b = eOut(range(p, 0.15, 0.6))
    cards.current!.querySelectorAll<HTMLElement>('.c-card').forEach((c, i) => {
      const t = eOut(range(p, 0.12 + i * 0.05, 0.5 + i * 0.05))
      c.style.opacity = String(t)
      c.style.transform = `translate3d(0,${(1 - t) * 60}px,0)`
    })
    foot.current!.style.opacity = String(b)
  })
  const items = [
    { k: 'Email', v: profile.email, href: `mailto:${profile.email}`, cls: 'c-mail', ext: false, cur: 'Write' },
    { k: 'Phone', v: profile.phone, href: profile.phoneHref, cls: '', ext: false, cur: 'Call' },
    { k: 'LinkedIn', v: 'santhosh-b', href: profile.linkedin, cls: '', ext: true, cur: 'Open' },
    { k: 'GitHub', v: 'santhoshprakashb-hub', href: profile.github, cls: '', ext: true, cur: 'Open' },
    { k: 'CV', v: 'Download PDF', href: profile.resume, cls: '', ext: true, cur: 'PDF' },
  ]
  return (
    <section id="contact" className="scene" style={{ height: '240vh' }}>
      <div className="sticky contact">
        <div className="contact-top" ref={top}>
          <div className="label mono">Contact</div>
          <p>Have a system that needs an owner? {profile.open}</p>
        </div>
        <div className="contact-cards" ref={cards}>
          {items.map((it) => (
            <a key={it.k} className={'c-card ' + it.cls} href={it.href} data-cursor={it.cur}
              {...(it.ext ? { target: '_blank', rel: 'noreferrer' } : {})}>
              <span className="c-k mono">{it.k}</span>
              <span className="c-v">{it.v}</span>
              <span className="c-go" aria-hidden>↗</span>
            </a>
          ))}
        </div>
        <footer className="foot mono" ref={foot}>
          <span>© {YEAR} {profile.full} · {profile.location}<span className="hide-m"> · Languages: {profile.languages}</span></span>
          <button onClick={() => scrollToId('hero')} data-cursor="Up">Back to top ↑</button>
        </footer>
      </div>
    </section>
  )
}
