import { useEffect, useRef, type ReactNode } from 'react'
import gsap from 'gsap'

/** 3D card that tilts toward the cursor with a moving glare. */
export default function TiltCard({ children, className = '', max = 14 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current!
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.7, ease: 'power3.out' })
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.7, ease: 'power3.out' })
    gsap.set(el, { transformPerspective: 800 })
    const mv = (e: PointerEvent) => {
      const b = el.getBoundingClientRect()
      const x = (e.clientX - b.left) / b.width
      const y = (e.clientY - b.top) / b.height
      ry((x - 0.5) * max * 2)
      rx(-(y - 0.5) * max * 2)
      el.style.setProperty('--gx', `${x * 100}%`)
      el.style.setProperty('--gy', `${y * 100}%`)
    }
    const lv = () => { rx(0); ry(0) }
    el.addEventListener('pointermove', mv)
    el.addEventListener('pointerleave', lv)
    return () => {
      el.removeEventListener('pointermove', mv)
      el.removeEventListener('pointerleave', lv)
    }
  }, [max])
  return (
    <div className={'tilt ' + className} ref={ref}>
      {children}
      <div className="glare" />
    </div>
  )
}
