import { useMemo, useRef } from 'react'
import { projects, type Visual } from '../data'
import { useScene, range, eInOut, eOut } from '../engine/hooks'
import { Roll } from '../components/Chrome'

/* A red perspective floor that rushes forward while she types. */
export function WorkBack() {
  const root = useRef<HTMLDivElement>(null)
  const floor = useRef<HTMLDivElement>(null)
  useScene('work', ({ p, vis }) => {
    root.current!.style.opacity = String(vis)
    root.current!.style.visibility = vis <= 0 ? 'hidden' : 'visible'
    floor.current!.style.backgroundPosition = `0 ${p * 2400}px, 0 0`
  })
  return (
    <div className="work-back" ref={root}>
      <div className="floor-wrap"><div className="floor" ref={floor} /></div>
    </div>
  )
}

function Visual({ kind }: { kind: Visual }) {
  const cells = useMemo(() => Array.from({ length: 96 }, (_, i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x) }), [])
  if (kind === 'tenants')
    return (
      <div className="vis vis-tenants">
        <div className="vt-ai mono">✦ AI drafts → <b>you approve</b></div>
        <div className="vt-api mono">tenant-aware API</div>
        <div className="vt-cols">
          {cells.slice(0, 20).map((v, i) => (
            <span key={i} style={{ ['--h' as any]: 0.35 + v * 0.65, animationDelay: `${i * 0.08}s` }} />
          ))}
        </div>
        <div className="vt-shards">
          {['shard 1', 'shard 2', 'shard 3', 'shard 4'].map((x) => <span key={x} className="mono">{x}</span>)}
        </div>
      </div>
    )
  if (kind === 'voice')
    return (
      <div className="vis vis-voice">
        <div className="chat mono">“What did I spend at the airport last week?”</div>
        <div className="wave">
          {cells.slice(0, 28).map((v, i) => (
            <span key={i} style={{ ['--v' as any]: v, animationDelay: `${i * 0.06}s` }} />
          ))}
        </div>
        <div className="chat chat-ai mono">✦ Answered from the bank’s own records · read-only</div>
      </div>
    )
  return (
    <div className="vis vis-heat">
      <div className="vm-clouds mono"><span>AWS</span><span>NTT</span><span>VMware</span></div>
      <div className="heat-grid">
        {cells.map((v, i) => (
          <span key={i} style={{ ['--v' as any]: v, animationDelay: `${(i % 12) * 0.12 + Math.floor(i / 12) * 0.05}s` }} />
        ))}
      </div>
      <div className="heat-legend mono"><span>provisioned</span><i /><span>configured</span></div>
    </div>
  )
}

export default function Work() {
  const cards = useRef<HTMLDivElement[]>([])
  const head = useRef<HTMLDivElement>(null)
  const count = useRef<HTMLSpanElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const N = projects.length

  useScene('work', ({ enter, p, exit }) => {
    // deck with a little dwell on each card
    const raw = range(p, 0.06, 0.94) * (N - 1)
    const base = Math.floor(raw)
    const q = Math.min(N - 1, base + eInOut(raw - base))
    cards.current.forEach((c, i) => {
      const d = q - i
      let z, y, rx, op, sc, cv
      if (d <= 0) {
        z = d * 300
        y = d * 3.2
        rx = d * -4
        sc = 1
        op = Math.max(0, 1 + d * 0.38)
        // a card waiting behind shows only its edge: its text comes in as it reaches the front
        cv = Math.max(0, Math.min(1, 1 + d * 1.6))
      } else {
        z = d * 900
        y = -d * 12
        rx = d * 28
        sc = 1
        // the card leaving clears out before the next one's text is readable
        op = Math.max(0, 1 - d * 2.6)
        cv = Math.max(0, 1 - d * 3.2)
      }
      c.style.setProperty('--cv', cv.toFixed(3))
      const intro = eOut(range(enter, 0.4, 1))
      const ex = exit
      c.style.transform = `translate3d(${-ex * 40}vw,${y + (1 - intro) * 60}vh,${z}px) rotateX(${rx}deg) rotateY(${(1 - intro) * -25 + ex * -20}deg) scale(${sc})`
      c.style.opacity = String(op * Math.min(1, intro * 1.4) * Math.max(0, 1 - ex * 2.4))
      c.style.zIndex = String(100 - Math.round(Math.abs(d) * 10) + (d > 0 ? -50 : 0))
      c.style.pointerEvents = Math.abs(d) < 0.4 ? 'auto' : 'none'
    })
    const idx = Math.round(q)
    count.current!.textContent = String(idx + 1).padStart(2, '0')
    bar.current!.style.transform = `scaleX(${q / (N - 1)})`
    head.current!.style.opacity = String(Math.min(1, enter * 1.6) * Math.max(0, 1 - exit * 2.4))
  })

  return (
    <section id="work" className="scene" style={{ height: '460vh' }}>
      <div className="sticky">
        <div className="work-head" ref={head}>
          <h2 className="label mono">Selected work</h2>
          <div className="work-count">
            <span ref={count}>01</span><span className="of">/ 0{N}</span>
          </div>
          <div className="work-bar"><div ref={bar} /></div>
        </div>

        <div className="deck">
          {projects.map((pr, i) => (
            <div className="card" key={pr.name} ref={(e) => { if (e) cards.current[i] = e }}>
              <div className="card-info">
                <div className="card-top mono">
                  <span>{pr.kind}</span>
                </div>
                <h3>{pr.name}</h3>
                <div className="card-fig"><b>{pr.fig}</b><span className="mono">{pr.figLabel}</span></div>
                <p>{pr.desc}</p>
                <div className="chips">
                  {pr.tech.map((t) => <span key={t}>{t}</span>)}
                </div>
                <a className="card-link" href={pr.link} data-cursor="Read">
                  <Roll>Read the case study</Roll> <span>↗</span>
                </a>
              </div>
              <Visual kind={pr.visual} />
            </div>
          ))}
        </div>

      </div>
    </section>
  )
}
