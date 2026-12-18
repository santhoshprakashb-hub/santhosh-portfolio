import { useEffect, useRef, useState, type ReactNode } from 'react'
import gsap from 'gsap'
import { onStage, SCENES, scrollToId } from '../engine/director'
import { profile } from '../data'

/* ───────────────────────── Cursor ───────────────────────── */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (matchMedia('(pointer: coarse)').matches) return
    document.documentElement.classList.add('has-cursor')
    const p = { x: innerWidth / 2, y: innerHeight / 2 }
    const r = { x: p.x, y: p.y }
    const mv = (e: PointerEvent) => {
      p.x = e.clientX
      p.y = e.clientY
      const t = (e.target as HTMLElement)?.closest?.('[data-cursor]') as HTMLElement | null
      ring.current!.classList.toggle('big', !!t)
      label.current!.textContent = t?.dataset.cursor || ''
    }
    const tick = () => {
      r.x += (p.x - r.x) * 0.16
      r.y += (p.y - r.y) * 0.16
      dot.current!.style.transform = `translate3d(${p.x}px,${p.y}px,0)`
      ring.current!.style.transform = `translate3d(${r.x}px,${r.y}px,0)`
    }
    window.addEventListener('pointermove', mv)
    gsap.ticker.add(tick)
    return () => {
      window.removeEventListener('pointermove', mv)
      gsap.ticker.remove(tick)
    }
  }, [])
  return (
    <>
      <div className="c-dot" ref={dot} />
      <div className="c-ring" ref={ring}><span ref={label} /></div>
    </>
  )
}

/* ───────────────────────── Magnetic ───────────────────────── */
export function Magnetic({ children, strength = 0.35 }: { children: ReactNode; strength?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current!
    const inner = el.firstElementChild as HTMLElement
    const xTo = gsap.quickTo(inner, 'x', { duration: 0.6, ease: 'elastic.out(1,0.4)' })
    const yTo = gsap.quickTo(inner, 'y', { duration: 0.6, ease: 'elastic.out(1,0.4)' })
    const mv = (e: PointerEvent) => {
      const b = el.getBoundingClientRect()
      xTo((e.clientX - (b.left + b.width / 2)) * strength)
      yTo((e.clientY - (b.top + b.height / 2)) * strength)
    }
    const lv = () => { xTo(0); yTo(0) }
    el.addEventListener('pointermove', mv)
    el.addEventListener('pointerleave', lv)
    return () => {
      el.removeEventListener('pointermove', mv)
      el.removeEventListener('pointerleave', lv)
    }
  }, [strength])
  return <div className="magnetic" ref={ref}>{children}</div>
}

/** Text that rolls to a duplicate of itself on hover */
export function Roll({ children }: { children: string }) {
  return (
    <span className="roll">
      <span className="roll-in">
        <span>{children}</span>
        <span aria-hidden>{children}</span>
      </span>
    </span>
  )
}

/* ───────────────────────── HUD ───────────────────────── */
export function Hud() {
  const bar = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    let lastScene = -1
    const off = onStage((s) => {
      root.current!.classList.toggle('on-red', SCENES[s.scene].id === 'contact' && (s.t === 0 || s.t > 0.6))
      bar.current!.style.transform = `scaleY(${s.progress})`
      if (s.scene !== lastScene) {
        lastScene = s.scene
        setActive(s.scene)
      }
    })
    return () => { off() }
  }, [])

  // phone menu: Esc closes it, and the page doesn't scroll behind it
  useEffect(() => {
    document.documentElement.classList.toggle('menu-open', menu)
    if (!menu) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false) }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [menu])

  const go = (id: string) => {
    setMenu(false)
    scrollToId(id)
  }

  return (
    <div className="hud" ref={root}>
      <header className="hud-top">
        <button className="logo" onClick={() => go('hero')} data-cursor="Top" aria-label="Santhosh B, back to top">
          {profile.full}
        </button>
        <nav className="hud-nav">
          {SCENES.slice(1).map((s, i) => (
            <button key={s.id} className={active === i + 1 ? 'on' : ''} onClick={() => go(s.id)}>
              <Roll>{s.label}</Roll>
            </button>
          ))}
        </nav>
        <button
          className={'menu-btn' + (menu ? ' open' : '')}
          onClick={() => setMenu((m) => !m)}
          aria-expanded={menu}
          aria-controls="m-menu"
          aria-label={menu ? 'Close menu' : 'Open menu'}
        >
          <i /><i />
        </button>
      </header>
      <nav id="m-menu" className={'m-menu' + (menu ? ' open' : '')} aria-label="Sections" aria-hidden={!menu}>
        {SCENES.slice(1).map((s, i) => (
          <button
            key={s.id}
            className={active === i + 1 ? 'on' : ''}
            onClick={() => go(s.id)}
            tabIndex={menu ? 0 : -1}
            style={{ transitionDelay: menu ? `${0.06 + i * 0.04}s` : '0s' }}
          >
            <span className="mono">{String(i + 1).padStart(2, '0')}</span>
            {s.label}
          </button>
        ))}
      </nav>
      <div className="hud-br mono" aria-hidden="true">
        <div className="hud-rail"><div ref={bar} /></div>
      </div>
    </div>
  )
}

export function Grain() {
  return <div className="grain" aria-hidden />
}

