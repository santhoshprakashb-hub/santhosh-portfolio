/* cover.js: the liquid cover on each case-study page.
   The project image is redrawn in WebGL; moving across it sends ripples out from the pointer,
   with a slight colour split at the wave fronts, and scrolling bends it a little.
   Lazy: only on case-study pages, only with WebGL. The plain <img> underneath is the fallback.
   Build: esbuild assets/js/cover.js --bundle --format=iife --minify --outfile=assets/js/cover.bundle.js */
import * as THREE from "./vendor/three.module.min.js";

function boot() {
  const box = document.querySelector("[data-ripple]");
  const img = box && box.querySelector("img");
  const canvas = box && box.querySelector("canvas");
  if (!box || !img || !canvas) return;
  const go = () => start(box, img, canvas);
  if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

function start(box, img, canvas) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true }); } catch (e) { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const tex = new THREE.Texture(img);
  tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const MAX = 10;
  const U = {
    uTex: { value: tex }, uTime: { value: 0 }, uBox: { value: new THREE.Vector2(1, 1) },
    uImg: { value: new THREE.Vector2(img.naturalWidth, img.naturalHeight) },
    uDrops: { value: Array.from({ length: MAX }, () => new THREE.Vector4(0, 0, -99, 0)) }, uVel: { value: 0 }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `
      uniform sampler2D uTex; uniform float uTime, uVel; uniform vec2 uBox, uImg; uniform vec4 uDrops[${MAX}];
      varying vec2 vUv;
      vec2 cover(vec2 uv) {                     /* object-fit: cover, anchored to the top, like the <img> */
        float rb = uBox.x / uBox.y, ri = uImg.x / uImg.y;
        vec2 s = rb > ri ? vec2(1.0, ri / rb) : vec2(rb / ri, 1.0);
        return vec2((uv.x - 0.5) * s.x + 0.5, 1.0 - (1.0 - uv.y) * s.y);
      }
      void main() {
        vec2 uv = vUv, off = vec2(0.0); float amp = 0.0;
        vec2 asp = vec2(uBox.x / uBox.y, 1.0);
        for (int i = 0; i < ${MAX}; i++) {
          vec4 d = uDrops[i];                  /* x, y, start time, strength */
          float age = uTime - d.z;
          if (age < 0.0 || age > 2.4) continue;
          vec2 v = (uv - d.xy) * asp; float r = length(v);
          float front = age * 0.55;
          float w = sin((r - front) * 38.0) * exp(-abs(r - front) * 14.0) * exp(-age * 1.6) * d.w;
          off += (r > 0.0001 ? v / r : vec2(0.0)) * w * 0.022 / asp;
          amp += abs(w);
        }
        off.y += sin(uv.x * 9.0 + uTime * 2.0) * 0.006 * uVel;
        vec2 c = cover(uv + off);
        float split = 0.0035 * clamp(amp, 0.0, 1.5);
        vec3 col = vec3(texture2D(uTex, c + vec2(split, 0.0)).r, texture2D(uTex, c).g, texture2D(uTex, c - vec2(split, 0.0)).b);
        col += vec3(0.96, 0.65, 0.14) * 0.06 * clamp(amp, 0.0, 1.0);
        gl_FragColor = vec4(col, 1.0);
      }`
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  scene.add(quad);

  let running = false, visible = true, t0 = performance.now(), lastDrop = 0, di = 0, lx = -1, ly = -1, lastY = scrollY, vel = 0;
  function resize() {
    const r = box.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false); U.uBox.value.set(r.width, r.height);
    draw();
  }
  function draw() { U.uTime.value = (performance.now() - t0) / 1000; renderer.render(scene, camera); }
  function loop() {
    if (!running) return;
    const dy = Math.abs(scrollY - lastY); lastY = scrollY;
    vel += (Math.min(1, dy / 40) - vel) * 0.1; U.uVel.value = vel;
    draw();
    const live = U.uDrops.value.some(d => U.uTime.value - d.z < 2.4) || vel > 0.01;
    if (live) requestAnimationFrame(loop); else running = false;
  }
  function kick() { if (!running && visible && !reduce) { running = true; requestAnimationFrame(loop); } }
  function drop(x, y, s) { U.uDrops.value[di].set(x, y, U.uTime.value, s); di = (di + 1) % MAX; kick(); }
  box.addEventListener("pointermove", e => {
    if (reduce) return;
    const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
    const now = performance.now(), dist = lx < 0 ? 1 : Math.hypot(x - lx, y - ly);
    if (now - lastDrop > 70 && dist > 0.012) { U.uTime.value = (now - t0) / 1000; drop(x, y, Math.min(1, 0.35 + dist * 8)); lastDrop = now; lx = x; ly = y; }
  }, { passive: true });
  box.addEventListener("pointerdown", e => { if (reduce) return; const r = box.getBoundingClientRect(); U.uTime.value = (performance.now() - t0) / 1000; drop((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height, 1); }, { passive: true });
  addEventListener("scroll", kick, { passive: true });
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(box);
  new ResizeObserver(resize).observe(box);
  addEventListener("pagehide", () => { running = false; tex.dispose(); mat.dispose(); quad.geometry.dispose(); renderer.dispose(); }, { once: true });
  resize();
  box.classList.add("is-live");
  /* one welcome ripple from the centre */
  if (!reduce) setTimeout(() => { U.uTime.value = (performance.now() - t0) / 1000; drop(0.5, 0.55, 0.8); }, 350);
  window.__sbCover = { drop: (x, y) => { U.uTime.value = (performance.now() - t0) / 1000; drop(x, y, 1); } };
}
