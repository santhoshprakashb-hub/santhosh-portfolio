import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import { onScene, type SceneState } from './director'

/** Subscribe to a scene's scroll state. Callback should mutate DOM via refs. */
export function useScene(id: string, cb: (s: SceneState) => void) {
  const fn = useRef(cb)
  useEffect(() => { fn.current = cb })
  useEffect(() => onScene(id, (s) => fn.current(s)), [id])
}

/** Split a string into word spans (for scroll reveals). */
export const words = (t: string) => t.split(' ')

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
/** remap v from [a,b] → [0,1] clamped */
export const range = (v: number, a: number, b: number) => cl((v - a) / (b - a))
export const eOut = (t: number) => 1 - Math.pow(1 - t, 3)
export const eInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/**
 * Count a set of odometers up to their targets ONCE (a timed tween, so they always
 * finish on the exact whole number). Calling it again does nothing.
 */
type Settable = { set: (v: number) => void } | null
export function countOnce(flag: { done: boolean }, handles: Settable[], targets: number[], stagger = 0.12) {
  if (flag.done) return
  flag.done = true
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  targets.forEach((to, i) => {
    const h = handles[i]
    if (!h) return
    if (reduce) { h.set(to); return }
    const o = { v: 0 }
    gsap.to(o, {
      v: to, duration: 1.6, delay: i * stagger, ease: 'power3.out',
      onUpdate: () => h.set(o.v), onComplete: () => h.set(to),
    })
  })
}
