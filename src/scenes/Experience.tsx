import { useRef } from 'react'
import gsap from 'gsap'
import { chapters } from '../data'
import { useScene, range, eOut, cl } from '../engine/hooks'
import Odometer, { type OdoHandle } from '../components/Odometer'

/*
 * Experience, restored from the first red version's "Journey" scene
 * (src/scenes/Journey.tsx in the original reference build): a colossal outlined
 * year rolls BEHIND the picture while the milestones change with scroll.
 * Improved: one picture per chapter (each illustration is used only here),
 * changes are a diagonal "blade" wipe (the site's one transition), the year rolls
 * to whole numbers with a timed tween (never stuck between digits), and a
 * vertical timeline on the right jumps to any chapter.
 * Below 820px it becomes a vertical list, each picture with its year behind it.
 */
export default function Experience() {
  const N = chapters.length
  const imgs = useRef<HTMLDivElement[]>([])
  const panels = useRef<HTMLDivElement[]>([])
  const nodes = useRef<HTMLButtonElement[]>([])
  const fill = useRef<HTMLDivElement>(null)
  const head = useRef<HTMLDivElement>(null)
  const stageEl = useRef<HTMLDivElement>(null)
  const count = useRef<HTMLSpanElement>(null)
  const odo = useRef<OdoHandle>(null)
  const yr = useRef({ v: chapters[0].from, active: -1 })

  const rollTo = (i: number) => {
    if (yr.current.active === i) return
    yr.current.active = i
    gsap.to(yr.current, {
      v: chapters[i].from,
      duration: 0.5,
      ease: 'power2.out',
      overwrite: true,
      onUpdate: () => odo.current?.set(yr.current.v),
      onComplete: () => odo.current?.set(chapters[i].from),
    })
    if (count.current) count.current.textContent = String(i + 1).padStart(2, '0')
  }

  useScene('experience', ({ enter, p, exit }) => {
    if (enter <= 0 || exit >= 1) return
    const fade = Math.min(1, enter * 1.5) * Math.max(0, 1 - exit * 2.4)
    head.current!.style.opacity = String(fade)
    const mobile = innerWidth < 820
    if (mobile) {
      stageEl.current!.style.opacity = '1'
      return
    }
    stageEl.current!.style.opacity = String(fade)
    stageEl.current!.style.transform = `translate3d(0,${(1 - eOut(enter)) * 10 - exit * 10}vh,0)`

    const seg = cl(p * 1.04) * N
    const i = Math.min(N - 1, Math.floor(seg))
    const local = seg - i
    const t = i < N - 1 ? eOut(range(local, 0.66, 1)) : 0
    // the year turns as the new picture starts to wipe in, not after it
    const active = t > 0.2 ? i + 1 : i
    rollTo(active)

    imgs.current.forEach((el, k) => {
      let clip: string
      if (k < i) clip = 'polygon(0 0,100% 0,100% 100%,0 100%)'
      else if (k === i) clip = 'polygon(0 0,100% 0,100% 100%,0 100%)'
      else if (k === i + 1 && t > 0) {
        // blade wipe from left to right with a slanted edge
        const e = -20 + t * 140
        clip = `polygon(0 0,${e + 20}% 0,${e}% 100%,0 100%)`
      } else clip = 'polygon(0 0,0 0,0 100%,0 100%)'
      el.style.clipPath = clip
      el.style.zIndex = String(k)
      const img = el.firstElementChild as HTMLElement
      const own = k === i ? local : k === i + 1 ? t - 1 : 0
      img.style.transform = `scale(${1.06 - Math.max(0, Math.min(1, own + 1)) * 0.06}) translate3d(0,${own * -3}%,0)`
    })
    panels.current.forEach((el, k) => {
      // sequential: the old chapter leaves before the new one arrives (no overlap)
      const v = k === i ? 1 - range(t, 0, 0.45) : k === i + 1 ? range(t, 0.55, 1) : 0
      el.style.opacity = String(v)
      el.style.transform = `translate3d(0,${(k === i ? -range(t, 0, 0.45) : k === i + 1 ? 1 - range(t, 0.55, 1) : 1) * 36}px,0)`
      el.style.visibility = v <= 0.01 ? 'hidden' : 'visible'
    })
    nodes.current.forEach((n, k) => n.classList.toggle('on', k === active))
    fill.current!.style.transform = `scaleY(${(i + t) / (N - 1)})`
  })

  const jump = (k: number) => {
    const sec = document.getElementById('experience')
    const lenis = (window as unknown as { __lenis?: { scrollTo: (y: number, o: object) => void } }).__lenis
    if (!sec || !lenis) return
    const top = sec.getBoundingClientRect().top + scrollY
    if (innerWidth < 820) {
      const el = panels.current[k]
      lenis.scrollTo(el.getBoundingClientRect().top + scrollY - 90, { duration: 1.4 })
      return
    }
    const pp = (k + 0.3) / N / 1.04
    lenis.scrollTo(top + pp * (sec.offsetHeight - innerHeight), { duration: 1.6 })
  }

  return (
    <section id="experience" className="scene xp" style={{ height: `${N * 125 + 40}vh` }}>
      <div className="sticky">
        <div className="xp-head" ref={head}>
          <div className="label mono">Experience</div>
          <h2 className="xp-title">Intern to <span className="red">technical lead.</span></h2>
        </div>

        <div className="xp-stage" ref={stageEl}>
          <div className="xp-year" aria-hidden>
            <Odometer ref={odo} digits={4} pad className="year-odo" />
          </div>
          <div className="xp-frame">
            {chapters.map((c, k) => (
              <div className="xp-img" key={c.id} ref={(e) => { if (e) imgs.current[k] = e }}>
                <img src={c.img} alt={c.alt} loading={k < 2 ? 'eager' : 'lazy'} decoding="async" width={760} height={1216} />
              </div>
            ))}
            <div className="xp-count mono"><span ref={count}>01</span> / {String(N).padStart(2, '0')}</div>
          </div>
        </div>

        <div className="xp-panels">
          {chapters.map((c, k) => (
            <div className="xp-panel" key={c.id} ref={(e) => { if (e) panels.current[k] = e }}>
              <figure className="xp-m-pic"><img src={c.img} alt="" loading="lazy" decoding="async" width={760} height={1216} /><span aria-hidden>{c.from}</span></figure>
              <div className="xp-years mono">{c.years}</div>
              <h3>{c.role}</h3>
              <div className="xp-org">{c.org} <span>· {c.place}</span></div>
              <ul>{c.points.map((pt) => <li key={pt}>{pt}</li>)}</ul>
              {c.projects && (
                <div className="xp-projects">
                  {c.projects.map((pr) => (
                    <div key={pr.name}><b>{pr.name}</b> <span className="mono">{pr.when}</span><p>{pr.text}</p></div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <nav className="xp-rail" aria-label="Career chapters">
          <div className="xp-rail-line"><div ref={fill} /></div>
          {chapters.map((c, k) => (
            <button key={c.id} ref={(e) => { if (e) nodes.current[k] = e }} onClick={() => jump(k)} data-cursor="Go">
              <i />
              <span className="mono">{c.from}</span>
              <b>{c.org.split(' · ').pop()}</b>
            </button>
          ))}
        </nav>
      </div>
    </section>
  )
}
