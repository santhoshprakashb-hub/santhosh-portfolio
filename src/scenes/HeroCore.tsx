import { useEffect, useRef } from 'react'
import { useScene, range } from '../engine/hooks'

/*
 * 3D hero: a field of fine ink and red dots that drift slowly and part
 * around the mouse. Scrolling out of the hero lifts and fades them. three.js
 * loads after the intro, the loop parks when the hero is off screen or the
 * tab is hidden, and reduced motion gets one still frame.
 */
type Core = { setFade: (v: number) => void; dispose: () => void }

export default function HeroCore() {
  const host = useRef<HTMLDivElement>(null)
  const core = useRef<Core | null>(null)
  const fade = useRef(1)
  const scroll = useRef(0)

  useEffect(() => {
    let dead = false
    const start = () => {
      import('three').then((T) => {
        if (dead || !host.current) return
        core.current = build(T, host.current, () => fade.current, () => scroll.current)
      })
    }
    if (document.documentElement.classList.contains('pl-active')) {
      window.addEventListener('intro', start, { once: true })
    } else start()
    return () => {
      dead = true
      window.removeEventListener('intro', start)
      core.current?.dispose()
      core.current = null
    }
  }, [])

  useScene('hero', ({ exit }) => {
    fade.current = 1 - range(exit, 0.0, 0.3)
    scroll.current = exit
    core.current?.setFade(fade.current)
  })

  return <div className="hero-core" ref={host} aria-hidden="true" />
}

function build(T: typeof import('three'), el: HTMLDivElement, getFade: () => number, getScroll: () => number): Core {
  const css = getComputedStyle(document.documentElement)
  const RED = new T.Color(css.getPropertyValue('--red').trim() || '#e60f0f')
  const INK = new T.Color(css.getPropertyValue('--ink').trim() || '#0d0d0d')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const mobile = () => innerWidth <= 820

  const renderer = new T.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setClearColor(0x000000, 0)
  el.appendChild(renderer.domElement)

  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(30, 1, 0.1, 100)
  camera.position.set(0, 0, 12)

  const N = mobile() ? 900 : 2400
  const base = new Float32Array(N * 3)
  const seed = new Float32Array(N)
  const hot = new Float32Array(N)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(base, 3))
  geo.setAttribute('aSeed', new T.BufferAttribute(seed, 1))
  geo.setAttribute('aHot', new T.BufferAttribute(hot, 1))

  const uni = {
    uTime: { value: 0 },
    uMouse: { value: new T.Vector2(99, 99) },
    uFade: { value: 1 },
    uScroll: { value: 0 },
    uClear: { value: 1 },
    uPx: { value: renderer.getPixelRatio() },
    uInk: { value: INK },
    uRed: { value: RED },
  }
  const mat = new T.ShaderMaterial({
    uniforms: uni,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute float aSeed; attribute float aHot;
      uniform float uTime, uScroll, uPx; uniform vec2 uMouse;
      uniform float uClear;
      varying float vHot; varying float vA;
      void main() {
        vec3 p = position;
        float t = uTime * 0.25 + aSeed * 6.2831;
        p.x += sin(t + p.y * 0.4) * 0.25;
        p.y += cos(t * 0.8 + p.x * 0.3) * 0.25 + uScroll * (1.5 + aSeed * 2.5);
        p.z += sin(t * 0.6) * 0.3;
        // part around the mouse (mouse is on the z=0 plane, in world units)
        vec2 d = p.xy - uMouse;
        float r = length(d);
        p.xy += normalize(d + 1e-4) * smoothstep(1.6, 0.0, r) * 0.9;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (aHot > 0.5 ? 5.0 : 3.6) * uPx * (12.0 / -mv.z);
        vHot = aHot;
        vA = 0.55 + 0.45 * fract(aSeed * 13.7);
        // keep the copy column clear: fade by screen x (desktop) or screen y (phone)
        vec2 ndc = gl_Position.xy / gl_Position.w;
        vA *= uClear > 0.5 ? smoothstep(-0.25, 0.15, ndc.x) : smoothstep(-0.2, -0.45, ndc.y);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uInk, uRed; uniform float uFade;
      varying float vHot; varying float vA;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        if (dot(c, c) > 0.25) discard;
        vec3 col = mix(uInk, uRed, vHot);
        float soft = smoothstep(0.5, 0.15, length(c));
        float a = (vHot > 0.5 ? 1.0 : 0.55) * vA * soft * uFade;
        gl_FragColor = vec4(col, a);
      }`,
  })
  scene.add(new T.Points(geo, mat))

  let halfW = 5, halfH = 3
  const layout = () => {
    // denser toward the right (behind the photo), thin over the copy column
    for (let i = 0; i < N; i++) {
      const r1 = Math.random(), r2 = Math.random()
      const x = mobile() ? (r1 * 2 - 1) * halfW * 1.1 : (-1 + 2 * Math.pow(r1, 0.55)) * halfW * 1.1
      const y = mobile() ? -halfH * 1.1 + r2 * halfH * 1.4 : (r2 * 2 - 1) * halfH * 1.1
      base.set([x, y, (Math.random() * 2 - 1) * 2.5], i * 3)
      seed[i] = Math.random()
      hot[i] = Math.random() < 0.07 ? 1 : 0
    }
    geo.attributes.position.needsUpdate = true
    geo.attributes.aSeed.needsUpdate = true
    geo.attributes.aHot.needsUpdate = true
  }
  const resize = () => {
    const w = el.clientWidth, h = el.clientHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z
    halfW = halfH * camera.aspect
    uni.uClear.value = mobile() ? 0 : 1
    layout()
  }
  resize()
  addEventListener('resize', resize)

  const mouse = { x: 99, y: 99, tx: 99, ty: 99 }
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    mouse.tx = (e.clientX / innerWidth * 2 - 1) * halfW
    mouse.ty = -(e.clientY / innerHeight * 2 - 1) * halfH
    if (mouse.x > 50) { mouse.x = mouse.tx; mouse.y = mouse.ty }
  }
  const onLeave = () => { mouse.tx = 99; mouse.ty = 99 }
  addEventListener('pointermove', onMove, { passive: true })
  document.addEventListener('mouseleave', onLeave)

  let time = 0
  let last = performance.now()
  let raf = 0
  let visible = true

  const draw = (dt: number) => {
    time += dt
    const f = getFade()
    renderer.domElement.style.visibility = f <= 0.001 ? 'hidden' : 'visible'
    mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 6)
    mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 6)
    uni.uTime.value = time
    uni.uFade.value = f
    uni.uScroll.value = getScroll()
    uni.uMouse.value.set(mouse.x, mouse.y)
    renderer.render(scene, camera)
  }

  const loop = (now: number) => {
    raf = 0
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    draw(dt)
    if (visible && getFade() > 0.001 && !document.hidden) raf = requestAnimationFrame(loop)
  }
  const wake = () => {
    if (reduce || raf || !visible || document.hidden || getFade() <= 0.001) return
    last = performance.now()
    raf = requestAnimationFrame(loop)
  }

  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake() })
  io.observe(el)
  const onVis = () => wake()
  document.addEventListener('visibilitychange', onVis)

  draw(0)
  el.classList.add('on')
  wake()

  return {
    setFade() {
      if (reduce) draw(0)
      else wake()
    },
    dispose() {
      cancelAnimationFrame(raf)
      io.disconnect()
      removeEventListener('resize', resize)
      removeEventListener('pointermove', onMove)
      document.removeEventListener('mouseleave', onLeave)
      document.removeEventListener('visibilitychange', onVis)
      geo.dispose()
      mat.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
