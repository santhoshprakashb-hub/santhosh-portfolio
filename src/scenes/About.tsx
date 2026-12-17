import { useEffect, useRef } from 'react'
import { about } from '../data'
import { useScene, range, eOut, words, countOnce } from '../engine/hooks'
import Odometer, { type OdoHandle } from '../components/Odometer'
import TiltCard from '../components/TiltCard'


/*
 * The introduction: the first 1.5 seconds of the white-shirt video
 * (public/media/intro-once.mp4, 45 frames, no audio), played ONCE the first time
 * About comes into view, then held on its last frame. The "played" flag lives
 * outside React, so re-renders, scrolling away and back, or the scene callback
 * firing again can never restart it. Reduced motion shows the last frame only.
 */
const clip = { started: false, ended: false }

export function AboutBack() {
  const root = useRef<HTMLDivElement>(null)
  const disc = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const vid = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const v = vid.current!
    v.loop = false
    const end = () => {
      clip.ended = true
      v.pause()
      v.classList.add('held')
    }
    v.addEventListener('ended', end)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      clip.started = clip.ended = true
      v.poster = 'media/intro-end.webp'
    }
    return () => v.removeEventListener('ended', end)
  }, [])

  useScene('about', ({ enter, exit, vis, p }) => {
    root.current!.style.opacity = String(vis)
    root.current!.style.visibility = vis <= 0 ? 'hidden' : 'visible'
    const s = eOut(range(enter, 0.3, 1))
    disc.current!.style.opacity = String(s * (1 - exit))
    disc.current!.style.transform = `translate3d(${(1 - s) * -12}vw,0,0)`
    const r = eOut(range(enter, 0.25, 0.95))
    const f = frame.current!
    f.style.clipPath = `inset(${(1 - r) * 100}% 0 0 0 round 999px 999px 28px 28px)`
    f.style.transform = `translate3d(0,${(1 - r) * 8 - p * 6 - exit * 12}vh,0)`
    const v = vid.current!
    v.style.transform = `scale(${1.18 - r * 0.18 + p * 0.06})`
    // start once, when the arch is mostly revealed; never again
    if (!clip.started && r > 0.8) {
      clip.started = true
      v.src = v.dataset.src!
      v.play().catch(() => { clip.ended = true; v.poster = 'media/intro-end.webp' })
    }
  })
  return (
    <div className="about-back" ref={root}>
      <div className="shade" ref={disc} />
      <div className="intro-frame" ref={frame}>
        <video
          ref={vid}
          muted
          playsInline
          preload="none"
          poster="media/intro-poster.webp"
          data-src="media/intro-once.mp4"
          aria-label="Santhosh B, a short introduction clip"
        />
        <div className="intro-tag mono"><span className="pulse" /> Santhosh B · Coimbatore</div>
      </div>
    </div>
  )
}

const counted = { done: false }

export default function About() {
  const wordsRef = useRef<HTMLSpanElement[]>([])
  const head = useRef<HTMLDivElement>(null)
  const stats = useRef<HTMLDivElement>(null)
  const odos = useRef<(OdoHandle | null)[]>([])
  const list = words(about.manifesto)

  useScene('about', ({ enter, p, exit }) => {
    const n = list.length
    const prog = range(p, 0.02, 0.55) * (n + 4)
    wordsRef.current.forEach((w, i) => {
      const t = Math.min(1, Math.max(0, prog - i))
      w.style.opacity = String(0.1 + t * 0.9)
      w.style.transform = `translate3d(0,${(1 - t) * 0.25}em,0)`
      w.style.filter = t < 1 ? `blur(${(1 - t) * 4}px)` : ''
    })
    head.current!.style.transform = `translate3d(0,${(1 - eOut(enter)) * 20 - exit * 20}vh,0)`
    head.current!.style.opacity = String(Math.min(enter * 2, 1 - exit * 2.4))
    const sp = range(p, 0.5, 0.88)
    stats.current!.style.opacity = String(range(p, 0.42, 0.55) * Math.max(0, 1 - exit * 2.4))
    stats.current!.style.transform = `translate3d(0,${(1 - eOut(range(p, 0.42, 0.62))) * 10 - exit * 15}vh,0)`
    if (sp > 0.05) countOnce(counted, odos.current, about.stats.map((s) => s.value))
  })

  return (
    <section id="about" className="scene" style={{ height: '280vh' }}>
      <div className="sticky">
        <div className="about-col">
          <div ref={head}>
            <div className="label mono">About</div>
            <p className="manifesto">
              {list.map((w, i) => (
                <span
                  key={i}
                  className={'mw' + (about.red.includes(w.replace(/[.,:]/g, '')) ? ' red' : '')}
                  ref={(e) => { if (e) wordsRef.current[i] = e }}
                >
                  {w}
                </span>
              ))}
            </p>
          </div>
          <div className="stats" ref={stats}>
            {about.stats.map((s, i) => (
              <TiltCard key={i} className="stat">
                <div className="stat-num">
                  {s.prefix && <span className="red">{s.prefix}</span>}
                  <Odometer
                    ref={(h) => { odos.current[i] = h }}
                    digits={String(Math.floor(s.value)).length}
                    decimals={s.decimals}
                  />
                  {s.suffix && <span className="red">{s.suffix}</span>}
                </div>
                <div className="stat-label mono">{s.label}</div>
              </TiltCard>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
