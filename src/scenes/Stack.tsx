import { useEffect, useRef, useState } from 'react'
import { stack, leadership } from '../data'
import { useScene, range, eOut } from '../engine/hooks'

/*
 * Stack: the full technical profile from the résumé, grouped as it is there,
 * with how I lead alongside. A normal-flow section (not pinned): the picture
 * stays put while the groups reveal one by one; hovering a group lights it up.
 */
export default function Stack() {
  const root = useRef<HTMLElement>(null)
  const pic = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(0)

  useEffect(() => {
    const els = root.current!.querySelectorAll<HTMLElement>('.st-group, .st-lead li')
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach((e) => e.classList.add('in'))
      return
    }
    const io = new IntersectionObserver(
      (en) => en.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }),
      { rootMargin: '0px 0px -12% 0px' },
    )
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [])

  useScene('stack', ({ enter, p, exit }) => {
    if (enter <= 0 || exit >= 1) return
    const r = eOut(range(enter, 0.2, 0.9))
    pic.current!.style.setProperty('--r', r.toFixed(3))
    pic.current!.style.setProperty('--py', String(p))
  })

  const total = stack.reduce((n, g) => n + g.v.length, 0)

  return (
    <section id="stack" className="scene stack" ref={root}>
      <div className="st-wrap">
        <div className="st-side">
          <div className="st-pic" ref={pic}>
            <img src="chapters/capabilities.webp" alt="Illustration of Santhosh B at his desk in front of a microservices diagram" loading="lazy" decoding="async" width={760} height={1216} />
          </div>
        </div>
        <div className="st-main">
          <div className="label mono">Stack &amp; capabilities</div>
          <h2 className="sec-title">Everything<br />I build <span className="red">with.</span></h2>
          <p className="st-intro">{total} tools and practices in seven groups, exactly as they appear on my résumé.</p>

          <div className="st-groups">
            {stack.map((g, i) => (
              <div
                className={'st-group' + (open === i ? ' open' : '')}
                key={g.k}
                style={{ ['--d' as string]: `${i * 0.06}s` }}
                onMouseEnter={() => setOpen(i)}
                onFocus={() => setOpen(i)}
              >
                <div className="st-k">
                  <h3>{g.k}</h3>
                  <span className="st-n mono">{String(g.v.length).padStart(2, '0')}</span>
                </div>
                <div className="st-bar"><i style={{ width: `${(g.v.length / 14) * 100}%` }} /></div>
                <ul className="st-v">
                  {g.v.map((t, j) => <li key={t} style={{ ['--j' as string]: j }}>{t}</li>)}
                </ul>
              </div>
            ))}
          </div>

          <div className="st-lead">
            <h3 className="st-lead-h">How I lead</h3>
            <ul>
              {leadership.map((l, i) => <li key={l} style={{ ['--j' as string]: i }}>{l}</li>)}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
