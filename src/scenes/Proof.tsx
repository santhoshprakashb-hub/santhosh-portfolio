import { useRef } from 'react'
import { proof, ring } from '../data'
import { useScene, range, eOut, countOnce } from '../engine/hooks'
import Odometer, { type OdoHandle } from '../components/Odometer'

const counted = { done: false }

/** Numbers that prove the scale, then a ring of decisions, principles and lab work. */
export default function Proof() {
  const flips = useRef<HTMLDivElement[]>([])
  const odos = useRef<(OdoHandle | null)[]>([])
  const cyl = useRef<HTMLDivElement>(null)
  const head = useRef<HTMLDivElement>(null)
  const N = ring.length

  useScene('proof', ({ enter, p, exit }) => {
    const fade = Math.min(1, enter * 1.6) * Math.max(0, 1 - exit * 2.4)
    head.current!.style.opacity = String(fade)
    head.current!.style.transform = `translate3d(0,${(1 - eOut(enter)) * 14}vh,0)`
    proof.forEach((_, i) => {
      const t = eOut(range(enter, 0.45 + i * 0.1, 0.9 + i * 0.1))
      const el = flips.current[i]
      el.style.transform = `perspective(900px) rotateX(${(1 - t) * -100}deg)`
      el.style.opacity = String(t * Math.max(0, 1 - exit * 2.4))
    })
    if (enter > 0.75) countOnce(counted, odos.current, proof.map((a) => a.n), 0.15)
    const c = cyl.current!
    c.style.opacity = String(Math.min(1, enter * 1.4) * Math.max(0, 1 - exit * 2.4))
    c.style.transform = `translateZ(-360px) rotateX(-14deg) rotateY(${-(range(p, 0, 1) * (360 - 360 / N)) - (1 - enter) * 60}deg)`
    c.style.pointerEvents = exit > 0.2 ? 'none' : ''
  })

  return (
    <section id="proof" className="scene" style={{ height: '340vh' }}>
      <div className="sticky">
        <div className="awards-col">
          <div ref={head}>
            <div className="label mono">Decisions &amp; proof</div>
            <div className="flips">
              {proof.map((a, i) => (
                <div className="flip" key={a.label} ref={(e) => { if (e) flips.current[i] = e }}>
                  <div className="flip-num">
                    <Odometer ref={(h) => { odos.current[i] = h }} digits={Math.max(1, String(a.n).length)} pad={a.n === 0} />
                    <span className="red">{a.s}</span>
                  </div>
                  <div className="flip-label mono">{a.label}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="cyl-stage">
            <div className="cyl" ref={cyl}>
              {ring.map((c, i) => {
                const face = (
                  <>
                    <div className="cert-t">{c.t}</div>
                    <div className="cert-o mono">{c.o}</div>
                    <span className="cert-seal">{c.href ? '↗' : '✓'}</span>
                  </>
                )
                return (
                  <div className="cert" key={c.t} style={{ transform: `rotateY(${(360 / N) * i}deg) translateZ(360px)` }}>
                    {c.href
                      ? <a className="cert-face" href={c.href} target="_blank" rel="noreferrer" data-cursor="Code">{face}</a>
                      : <div className="cert-face">{face}</div>}
                    <div className="cert-back" />
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
