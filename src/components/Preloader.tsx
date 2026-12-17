import { useEffect, useRef } from 'react'
import { profile } from '../data'
import { heroPortraitRect, stillImg } from '../engine/frames'
import { introMode, particleStep, SEEN_KEY } from './introMode'

/**
 * Opening film: "Signal to portrait".
 *
 * A deep field of light particles streams in from far behind the screen and
 * assembles, in perspective, into the hero itself: the portrait (each particle
 * takes the colour of the photo pixel it lands on) and the red name behind it.
 * Particles are released only as the real assets arrive (fonts, the portrait,
 * read byte by byte, and the page), so the counter can never run ahead.
 * When everything has landed, a light sweep passes over the image, the dark
 * field fades away and the particles dissolve into the real photo and the real
 * type, which sit at exactly the same pixels. There is no cut.
 *
 * WebGL, one draw call, ~25-45k points on desktop, fewer on phones.
 * Reduced motion, Save-Data and devices without WebGL get a short static screen.
 * A reload within the same session plays a shortened version.
 */

type Props = { progress: number; onIntro: (handoff: boolean) => void }

const VS = `
attribute vec3 aStart; attribute vec2 aTarget; attribute vec3 aColor; attribute vec3 aSeed;
uniform vec2 uRes; uniform float uTime, uReveal, uExit, uDpr, uStep, uSweep;
varying vec3 vColor; varying float vAlpha;
void main(){
  float kind = aSeed.z;            // 0 portrait, 1 name, 2 dust
  float t = clamp((uReveal - aSeed.x) / 0.35, 0.0, 1.0);
  float e = kind > 1.5 ? 0.0 : 1.0 - pow(1.0 - t, 3.0);
  vec2 c = uRes * 0.5;
  vec3 s = aStart;
  if (kind > 1.5) s.z = mod(s.z + uTime * 140.0 + 2600.0, 2600.0) - 2600.0;
  float ang = (uTime * 0.16 + s.z * 0.0005) * (1.0 - e);
  vec2 sp = s.xy - c;
  sp = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * sp;
  s.xy = sp + c;
  vec3 p = mix(s, vec3(aTarget, 0.0), e);
  p.xy += vec2(sin(uTime * 1.7 + aSeed.x * 40.0), cos(uTime * 1.3 + aSeed.x * 31.0)) * 0.45 * e * (1.0 - uExit);
  float k = 1100.0 / (1100.0 - p.z);
  vec2 scr = c + (p.xy - c) * k;
  gl_Position = vec4(scr.x / uRes.x * 2.0 - 1.0, 1.0 - scr.y / uRes.y * 2.0, 0.0, 1.0);
  float coc = clamp(-p.z / 700.0, 0.0, 3.0);
  float landed = kind < 0.5 ? uStep * 1.05 : uStep * 0.95;
  float size = kind > 1.5 ? 1.1 + aSeed.y * 1.2 : mix(1.0 + aSeed.y * 1.4, landed, e);
  gl_PointSize = (size + coc * 4.0) * uDpr;
  float a = mix(0.3 + aSeed.y * 0.45, 0.96, e) / (1.0 + coc * 2.0);
  float sw = exp(-pow((scr.x - (uSweep * (uRes.x + 500.0) - 250.0)) / 110.0, 2.0)) * e;
  vec3 warm = vec3(1.0, 0.95, 0.92);
  vec3 red = mix(vec3(1.0, 0.2, 0.17), vec3(0.9, 0.06, 0.06), uExit);
  vec3 col = kind > 0.5 && kind < 1.5 ? mix(warm, red, e) : mix(warm, aColor, e);
  if (kind > 1.5) col = aSeed.y > 0.86 ? vec3(1.0, 0.22, 0.2) : warm;
  vColor = col + sw * 0.55;
  vAlpha = a * (1.0 - uExit) * (kind > 1.5 ? 0.7 : 1.0);
}`
const FS = `
precision mediump float;
varying vec3 vColor; varying float vAlpha;
void main(){
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float m = 1.0 - smoothstep(0.42, 1.0, r);
  if (m <= 0.0) discard;
  gl_FragColor = vec4(vColor * vAlpha * m, vAlpha * m);
}`

export default function Preloader({ progress, onIntro }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const pct = useRef<HTMLSpanElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const status = useRef<HTMLSpanElement>(null)
  const prog = useRef(0)
  const introRef = useRef(onIntro)
  useEffect(() => { prog.current = progress }, [progress])
  useEffect(() => { introRef.current = onIntro }, [onIntro])

  useEffect(() => {
    document.getElementById('boot')?.remove()
    const html = document.documentElement
    html.classList.add('pl-active')
    const el = root.current!
    const canvas = cv.current!
    const mode = introMode()
    el.classList.add('pl-' + mode)
    const W = innerWidth
    const H = innerHeight
    const mobile = W < 820
    const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2)
    const STEP = particleStep(W)
    let raf = 0
    let shown = 0
    let reveal = 0
    let sweep = 0
    let exitT = 0
    let phase: 'load' | 'sweep' | 'exit' | 'done' = 'load'
    let introFired = false
    let skip = false
    let last = performance.now()
    const t0 = last
    const short = mode === 'short'

    const setPct = (v: number) => {
      const n = Math.floor(v * 100 + 1e-6)
      if (pct.current) pct.current.textContent = String(n).padStart(3, '0')
      if (bar.current) bar.current.style.transform = `scaleX(${v})`
      el.setAttribute('aria-valuenow', String(n))
      if (status.current)
        status.current.textContent = v < 0.3 ? 'Loading type' : v < 0.85 ? 'Loading the portrait' : v < 1 ? 'Composing the scene' : 'Ready'
    }

    const fireIntro = (handoff: boolean) => {
      if (introFired) return
      introFired = true
      html.classList.add('pl-handoff')
      introRef.current(handoff)
    }
    const finish = () => {
      if (phase === 'done') return
      phase = 'done'
      try { sessionStorage.setItem(SEEN_KEY, '1') } catch { /* ignore */ }
      fireIntro(mode !== 'static')
      el.style.display = 'none'
      html.classList.remove('pl-active')
      cancelAnimationFrame(raf)
      const lose = gl?.getExtension('WEBGL_lose_context')
      lose?.loseContext()
    }
    const onSkip = () => { skip = true }
    el.addEventListener('pointerdown', onSkip)
    addEventListener('keydown', onSkip)

    // ── static screen: reduced motion, Save-Data, no WebGL ──
    let gl: WebGLRenderingContext | null = null
    if (mode === 'static') {
      const tick = (now: number) => {
        const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
        last = now
        shown = Math.min(prog.current, shown + dt * 3)
        setPct(shown)
        if (prog.current >= 1 && shown >= 1 && phase === 'load') {
          phase = 'exit'
          el.classList.add('pl-fade')
          fireIntro(false)
          setTimeout(finish, 500)
        }
        if (phase !== 'done') raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
      return () => { cancelAnimationFrame(raf); removeEventListener('keydown', onSkip) }
    }

    // ── WebGL film ──
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true })!
    const sh = (type: number, src: string) => {
      const s = gl!.createShader(type)!
      gl!.shaderSource(s, src)
      gl!.compileShader(s)
      return s
    }
    const prg = gl.createProgram()!
    gl.attachShader(prg, sh(gl.VERTEX_SHADER, VS))
    gl.attachShader(prg, sh(gl.FRAGMENT_SHADER, FS))
    gl.linkProgram(prg)
    gl.useProgram(prg)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    const U = (n: string) => gl!.getUniformLocation(prg, n)
    const uRes = U('uRes'), uTime = U('uTime'), uReveal = U('uReveal'), uExit = U('uExit')
    const uDpr = U('uDpr'), uStep = U('uStep'), uSweep = U('uSweep')
    gl.uniform2f(uRes, W, H)
    gl.uniform1f(uDpr, dpr)
    gl.uniform1f(uStep, STEP)
    const attrs = ['aStart', 'aTarget', 'aColor', 'aSeed'].map((n) => gl!.getAttribLocation(prg, n))
    const sizes = [3, 2, 3, 3]
    const bufs = attrs.map(() => gl!.createBuffer()!)
    let count = 0
    const upload = (data: Float32Array[]) => {
      data.forEach((d, i) => {
        gl!.bindBuffer(gl!.ARRAY_BUFFER, bufs[i])
        gl!.bufferData(gl!.ARRAY_BUFFER, d, gl!.STATIC_DRAW)
        gl!.enableVertexAttribArray(attrs[i])
        gl!.vertexAttribPointer(attrs[i], sizes[i], gl!.FLOAT, false, 0, 0)
      })
      count = data[0].length / 3
    }
    const rnd = (a: number, b: number) => a + Math.random() * (b - a)
    const startPos = () => [rnd(-0.7 * W, 1.7 * W), rnd(-0.7 * H, 1.7 * H), rnd(-2600, -350)]

    // dust: immediate motion, before anything has loaded
    const DUST = mobile ? 700 : 1800
    const build = (pts: { x: number; y: number; r: number; g: number; b: number; d: number; kind: number }[]) => {
      const n = pts.length + DUST
      const S = new Float32Array(n * 3), T = new Float32Array(n * 2), C = new Float32Array(n * 3), D = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) {
        const [sx, sy, sz] = startPos()
        S.set([sx, sy, sz], i * 3)
        const p = pts[i]
        if (p) {
          T.set([p.x, p.y], i * 2)
          C.set([p.r, p.g, p.b], i * 3)
          D.set([p.d, Math.random(), p.kind], i * 3)
        } else {
          T.set([W / 2, H / 2], i * 2)
          D.set([0, Math.random(), 2], i * 3)
        }
      }
      upload([S, T, C, D])
    }
    build([])

    // targets: the portrait and the name, exactly where the hero will draw them
    let targetsReady = false
    const buildTargets = () => {
      if (targetsReady || !stillImg) return
      const pts: { x: number; y: number; r: number; g: number; b: number; d: number; kind: number }[] = []
      const rect = heroPortraitRect(W, H)
      if (rect) {
        const gw = Math.max(1, Math.round(rect.w / STEP))
        const gh = Math.max(1, Math.round(rect.h / STEP))
        const off = document.createElement('canvas')
        off.width = gw
        off.height = gh
        const o = off.getContext('2d', { willReadFrequently: true })!
        o.drawImage(stillImg, 0, 0, gw, gh)
        const px = o.getImageData(0, 0, gw, gh).data
        const fx = rect.x + rect.w * 0.5
        const fy = rect.y + rect.h * 0.32 // assemble from the face outward
        const maxD = Math.hypot(rect.w, rect.h) * 0.62
        for (let j = 0; j < gh; j++)
          for (let i = 0; i < gw; i++) {
            const q = (j * gw + i) * 4
            if (px[q + 3] < 150) continue
            const x = rect.x + (i + 0.5) * (rect.w / gw)
            const y = rect.y + (j + 0.5) * (rect.h / gh)
            const d = Math.min(0.98, (Math.hypot(x - fx, y - fy) / maxD) * 0.8 + Math.random() * 0.18)
            pts.push({ x, y, r: px[q] / 255, g: px[q + 1] / 255, b: px[q + 2] / 255, d, kind: 0 })
          }
      }
      // the giant red name: sample each letter where the hero lays it out
      const wraps = document.querySelectorAll<HTMLElement>('.hero-back .g-wrap')
      if (wraps.length) {
        const off = document.createElement('canvas')
        off.width = W
        off.height = H
        const o = off.getContext('2d', { willReadFrequently: true })!
        const fs = parseFloat(getComputedStyle(wraps[0].parentElement!).fontSize)
        o.font = `400 ${fs}px Anton, Impact, sans-serif`
        o.fillStyle = '#fff'
        let minX = W, maxX = 0
        wraps.forEach((w) => {
          const ch = w.textContent || ''
          if (!ch.trim()) return
          const r = w.getBoundingClientRect()
          const m = o.measureText(ch)
          const asc = m.actualBoundingBoxAscent, desc = m.actualBoundingBoxDescent
          o.fillText(ch, r.left + (r.width - m.width) / 2, r.top + r.height / 2 + (asc - desc) / 2)
          minX = Math.min(minX, r.left)
          maxX = Math.max(maxX, r.right)
        })
        const data = o.getImageData(0, 0, W, H).data
        const step = STEP * 0.95
        for (let y = 0; y < H; y += step)
          for (let x = 0; x < W; x += step) {
            if (data[(Math.round(y) * W + Math.round(x)) * 4 + 3] < 128) continue
            const d = Math.min(0.98, 0.12 + ((x - minX) / Math.max(1, maxX - minX)) * 0.7 + Math.random() * 0.14)
            pts.push({ x, y, r: 0.9, g: 0.06, b: 0.06, d, kind: 1 })
          }
      }
      build(pts)
      targetsReady = true
    }
    const tryTargets = () => document.fonts?.load('400 100px Anton').then(buildTargets, buildTargets)

    const frame = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
      last = now
      const real = prog.current
      // the counter moves continuously toward the real value, never past it
      shown = Math.min(real, shown + dt * (short ? 1.6 : 0.85) * (skip ? 3 : 1))
      if (real >= 1 && shown > 0.999) shown = 1
      setPct(shown)
      if (!targetsReady && stillImg) tryTargets()

      // particles may only travel as far as the assets have arrived
      const cap = targetsReady ? (shown < 1 ? shown : 1.36) : 0
      reveal = Math.min(cap, reveal + dt * (short ? 1.4 : 0.78) * (skip ? 3 : 1))

      if (phase === 'load' && targetsReady && reveal >= 1.35) phase = 'sweep'
      if (phase === 'sweep') {
        sweep += dt / (short ? 0.45 : 0.65)
        if (sweep >= 1) {
          phase = 'exit'
          el.classList.add('pl-exit')
          fireIntro(true)
        }
      }
      if (phase === 'exit') {
        exitT = Math.min(1, exitT + dt / (short ? 0.7 : 0.95))
        el.style.setProperty('--x', String(exitT * exitT * (3 - 2 * exitT)))
        if (exitT >= 1) { finish(); return }
      }
      // never hang: if the portrait never arrives, fall back after 8 s
      if (phase === 'load' && real >= 1 && !targetsReady && now - t0 > 8000) { phase = 'exit'; fireIntro(false) }

      gl!.viewport(0, 0, canvas.width, canvas.height)
      gl!.clearColor(0, 0, 0, 0)
      gl!.clear(gl!.COLOR_BUFFER_BIT)
      gl!.uniform1f(uTime, (now - t0) / 1000)
      gl!.uniform1f(uReveal, reveal)
      gl!.uniform1f(uSweep, sweep)
      gl!.uniform1f(uExit, Math.pow(exitT, 1.4))
      gl!.drawArrays(gl!.POINTS, 0, count)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('keydown', onSkip)
      el.removeEventListener('pointerdown', onSkip)
    }
  }, [])

  return (
    <div
      className="preloader"
      ref={root}
      role="progressbar"
      aria-label="Loading the portfolio of Santhosh B"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
    >
      <div className="pl-bg" />
      <canvas ref={cv} className="pl-canvas" aria-hidden />
      <div className="pl-static-name" aria-hidden>{profile.full}</div>
      <div className="pl-top mono"><span>{profile.full} — Portfolio</span><span>Technical Lead · Coimbatore</span></div>
      <div className="pl-bottom">
        <span className="pl-status mono" ref={status}>Loading type</span>
        <span className="pl-pct"><span ref={pct}>000</span><i>%</i></span>
      </div>
      <div className="pl-bar"><div ref={bar} /></div>
    </div>
  )
}
