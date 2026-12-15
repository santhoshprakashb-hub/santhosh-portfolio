/* hero.js: the blueprint in the hero, drawn in points of light.
   About 30,000 particles (half on phones) fly in from noise and settle into the netKampuss
   architecture: four sharded PostgreSQL slabs, 100 tenant columns (one per institution), the
   tenant-aware API plane with its tenant-context core, and the AI assistant above it.
   The cursor or a finger stirs a marigold swirl through them; they settle back when it stops.
   Pinned scroll steps (from site.js, "sb:step") re-light one layer at a time:
     1 tenancy: one institution lit, the rest dimmed
     2 the API: request packets cross the plane and drop through the core
     3 the AI: a drafted change turns orange, then green once a person approves it
   Everything moves in one vertex shader; JavaScript only updates uniforms and 12 packets.
   Build: esbuild assets/js/hero.js --bundle --format=iife --minify --outfile=assets/js/hero.bundle.js */
import * as THREE from "./vendor/three.module.min.js";

function boot() {
  const stage = document.querySelector("[data-stage]");
  const canvas = stage && stage.querySelector("canvas");
  if (stage && canvas) start(stage, canvas);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

function start(stage, canvas) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const hero = stage.closest("[data-hero]") || document.body;
  const small = Math.min(innerWidth, innerHeight) < 700 || coarse;

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" }); }
  catch (e) { return; }
  const DPR = Math.min(devicePixelRatio || 1, small ? 1.5 : 2);
  renderer.setPixelRatio(DPR);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 200);
  const model = new THREE.Group();
  scene.add(model);

  /* faint ground grid, in blueprint lines */
  const grid = new THREE.GridHelper(44, 44, 0x6f8fc4, 0x6f8fc4);
  grid.material.transparent = true; grid.material.opacity = 0.12; grid.material.depthWrite = false;
  scene.add(grid);

  /* ---------------- sample the architecture into points ---------------- */
  const D = small ? 12 : 22;                       /* points per unit of edge */
  const SH = 5.4, GAP = 0.55, OFF = SH / 2 + GAP / 2, SHARD_H = 0.9, PLANE_Y = 3.6, PLANE = 12.6, AI_Y = PLANE_Y + 2.3;
  const P = [], G = [], C = [];                    /* target position, group, column id */
  const rand = mulberry(20190107);
  function edge(a, b, g, c, dens) {
    const n = Math.max(2, Math.round(a.distanceTo(b) * (dens || D)));
    for (let i = 0; i < n; i++) { const t = (i + rand() * 0.6) / n; P.push(a.clone().lerp(b, t)); G.push(g); C.push(c); }
  }
  function box(cx, cy, cz, sx, sy, sz, g, c, dens) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy, y1 = cy + sy, z0 = cz - sz / 2, z1 = cz + sz / 2;
    const v = (x, y, z) => new THREE.Vector3(x, y, z);
    [[v(x0, y0, z0), v(x1, y0, z0)], [v(x0, y0, z1), v(x1, y0, z1)], [v(x0, y1, z0), v(x1, y1, z0)], [v(x0, y1, z1), v(x1, y1, z1)],
     [v(x0, y0, z0), v(x0, y0, z1)], [v(x1, y0, z0), v(x1, y0, z1)], [v(x0, y1, z0), v(x0, y1, z1)], [v(x1, y1, z0), v(x1, y1, z1)],
     [v(x0, y0, z0), v(x0, y1, z0)], [v(x1, y0, z0), v(x1, y1, z0)], [v(x0, y0, z1), v(x0, y1, z1)], [v(x1, y0, z1), v(x1, y1, z1)]]
      .forEach(([a, b]) => edge(a, b, g, c, dens));
  }
  const shardCentres = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => [sx * OFF, sz * OFF]);
  shardCentres.forEach(([x, z]) => {
    box(x, 0, z, SH, SHARD_H, SH, 0, -1);
    for (let i = 0; i < (small ? 120 : 260); i++) { P.push(new THREE.Vector3(x + (rand() - 0.5) * SH, SHARD_H, z + (rand() - 0.5) * SH)); G.push(0); C.push(-1); }
  });
  const TIERS = [0.75, 1.15, 1.6], colBase = [], colH = [];
  let ci = 0;
  shardCentres.forEach(([sx, sz]) => {
    for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) {
      const x = sx + (a - 2) * 0.98, z = sz + (b - 2) * 0.98, h = TIERS[(rand() * 3) | 0];
      colBase.push(new THREE.Vector3(x, SHARD_H, z)); colH.push(h);
      box(x, SHARD_H, z, 0.64, h, 0.64, 1, ci);
      ci++;
    }
  });
  for (let i = 0; i <= 12; i++) {
    const u = -PLANE / 2 + (i / 12) * PLANE, outer = i === 0 || i === 12;
    edge(new THREE.Vector3(u, PLANE_Y, -PLANE / 2), new THREE.Vector3(u, PLANE_Y, PLANE / 2), outer ? 2.5 : 2, -1, outer ? D : D * 0.42);
    edge(new THREE.Vector3(-PLANE / 2, PLANE_Y, u), new THREE.Vector3(PLANE / 2, PLANE_Y, u), outer ? 2.5 : 2, -1, outer ? D : D * 0.42);
  }
  edge(new THREE.Vector3(0, 0.25, 0), new THREE.Vector3(0, PLANE_Y, 0), 3, -1, 40);
  for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; P.push(new THREE.Vector3(Math.cos(a) * 0.42, PLANE_Y + 0.06, Math.sin(a) * 0.42)); G.push(3); C.push(-1); }
  const oct = [[0.8, 0, 0], [-0.8, 0, 0], [0, 0.8, 0], [0, -0.8, 0], [0, 0, 0.8], [0, 0, -0.8]].map(v => new THREE.Vector3(...v));
  [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [2, 5], [3, 4], [3, 5]].forEach(([a, b]) => edge(oct[a], oct[b], 4, -1, 46));

  /* packets ride on the same shader as group 5; JavaScript moves them */
  const NPK = 12, firstPk = P.length;
  for (let i = 0; i < NPK; i++) { P.push(new THREE.Vector3(0, -1000, 0)); G.push(5); C.push(-1); }

  const N = P.length;
  const pos = new Float32Array(N * 3), start = new Float32Array(N * 3), delay = new Float32Array(N), grp = new Float32Array(N), col = new Float32Array(N), rnd = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos.set([P[i].x, P[i].y, P[i].z], i * 3);
    /* start: a wide, flattened cloud of noise around the model */
    const r = 14 + rand() * 22, th = rand() * Math.PI * 2, ph = (rand() - 0.5) * 1.6;
    start.set([Math.cos(th) * r, 3 + Math.sin(ph) * 14, Math.sin(th) * r], i * 3);
    const g = G[i];
    delay[i] = g === 5 ? -99 : (g < 1 ? 0 : g < 2 ? 0.15 : g < 3 ? 0.6 : g < 4 ? 0.8 : 0.95) + rand() * 0.55 + (g === 1 ? Math.hypot(P[i].x, P[i].z) * 0.03 : 0);
    grp[i] = g; col[i] = C[i]; rnd[i] = rand();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aStart", new THREE.BufferAttribute(start, 3));
  geo.setAttribute("aDelay", new THREE.BufferAttribute(delay, 1));
  geo.setAttribute("aGroup", new THREE.BufferAttribute(grp, 1));
  geo.setAttribute("aCol", new THREE.BufferAttribute(col, 1));
  geo.setAttribute("aRand", new THREE.BufferAttribute(rnd, 1));

  const U = {
    uTime: { value: 0 }, uIntro: { value: reduce ? 99 : 0 }, uPixel: { value: DPR * 1.0 },
    uMouse: { value: new THREE.Vector2(9, 9) }, uMouseAmt: { value: 0 }, uAspect: { value: 1 },
    uDim: { value: 0 }, uFocus: { value: 31 }, uPlane: { value: 1 }, uAI: { value: 1 },
    uDraft: { value: 37 }, uDraftAmt: { value: 0 }, uDraftOk: { value: 0 }, uAiFloat: { value: 0 }, uAiSpin: { value: 0 },
    uSize: { value: small ? 135 : 125 }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aStart; attribute float aDelay, aGroup, aCol, aRand;
      uniform float uTime, uIntro, uPixel, uMouseAmt, uAspect, uDim, uFocus, uPlane, uAI, uDraft, uDraftAmt, uDraftOk, uAiFloat, uAiSpin, uSize;
      uniform vec2 uMouse;
      varying vec3 vColor; varying float vAlpha;
      const vec3 CHALK = vec3(0.66, 0.78, 0.97);
      const vec3 MARI = vec3(0.96, 0.65, 0.14);
      const vec3 OK = vec3(0.25, 0.70, 0.50);
      void main() {
        float t = clamp((uIntro - aDelay) / 1.4, 0.0, 1.0);
        float e = 1.0 - pow(1.0 - t, 3.0);
        vec3 p = position;
        if (aGroup > 3.5 && aGroup < 4.5) {            /* the assistant: spins and floats above the plane */
          float c = cos(uAiSpin), s = sin(uAiSpin);
          p = vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z) + vec3(0.0, ${AI_Y.toFixed(2)} + uAiFloat, 0.0);
        }
        /* curved flight from the noise cloud, with a little swirl on the way in */
        vec3 from = aStart;
        float sw = (1.0 - e) * 2.2 * (aRand - 0.5);
        vec3 q = mix(from, p, e) + vec3(sin(sw * 6.0), 0.0, cos(sw * 6.0)) * (1.0 - e) * 3.0;
        if (aGroup > 4.5) q = position;
        if (aGroup > 4.5 && position.y < -500.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vAlpha = 0.0; vColor = vec3(0.0); return; }
        /* resting shimmer */
        q += 0.025 * e * vec3(sin(uTime * 1.3 + aRand * 40.0), cos(uTime * 1.1 + aRand * 30.0), sin(uTime * 0.9 + aRand * 20.0));
        vec4 mv = modelViewMatrix * vec4(q, 1.0);
        vec4 clip = projectionMatrix * mv;
        vec2 ndc = clip.xy / clip.w;
        /* the cursor's swirl: push out and around, falling off with distance on screen */
        vec2 d = (ndc - uMouse) * vec2(uAspect, 1.0);
        float r = length(d);
        float f = exp(-r * r / 0.012) * uMouseAmt * e;
        vec2 dir = r > 0.0001 ? d / r : vec2(0.0);
        mv.xy += (dir * 0.9 + vec2(-dir.y, dir.x) * 1.4) * f * (-mv.z) * 0.045;
        gl_Position = projectionMatrix * mv;

        vec3 c = CHALK; float a = 0.5;
        if (aGroup < 0.5) a = 0.3;
        else if (aGroup < 1.5) {
          a = 0.62;
          bool focus = abs(aCol - uFocus) < 0.5, draft = abs(aCol - uDraft) < 0.5;
          if (focus) { c = mix(c, MARI, uDim); a = mix(a, 1.0, uDim); }
          else a *= 1.0 - 0.72 * uDim;
          if (draft && uDraftAmt > 0.01) { c = mix(c, mix(MARI, OK, uDraftOk), uDraftAmt); a = mix(a, 1.0, uDraftAmt); }
        }
        else if (aGroup < 2.25) a = 0.34 * uPlane;
        else if (aGroup < 3.0) { a = 0.7 * uPlane; c = mix(CHALK, MARI, 0.55); }
        else if (aGroup < 3.5) { c = MARI; a = 0.95 * min(1.0, uPlane); }
        else if (aGroup < 4.5) { c = MARI; a = 0.95 * uAI; }
        else { c = MARI; a = 1.0; }
        c = mix(c, MARI, clamp(f * 1.4, 0.0, 1.0));
        vAlpha = a * mix(0.18, 1.0, e) * (aGroup > 4.5 ? 1.0 : 1.0);
        vColor = c;
        float s = aGroup > 4.5 ? 3.2 : aGroup > 2.75 && aGroup < 4.5 ? 1.35 : 1.0;
        gl_PointSize = uSize * s * (1.0 + f * 1.4) * uPixel / -mv.z;
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vColor * vAlpha * a, vAlpha * a);
      }`
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  model.add(points);

  /* the draft: a dashed line from the assistant down to one institution, only in step 3 */
  const draftGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const draftMat = new THREE.LineDashedMaterial({ color: 0xF5A524, dashSize: 0.16, gapSize: 0.1, transparent: true, opacity: 0 });
  const draft = new THREE.Line(draftGeo, draftMat);
  model.add(draft);

  /* ---------------- story ---------------- */
  const STOPS = [
    { az: 42, polar: 57, r: 1.0, ty: 1.8 }, { az: 26, polar: 58, r: 0.86, ty: 1.4 },
    { az: 58, polar: 50, r: 0.98, ty: 3.0 }, { az: 38, polar: 46, r: 0.8, ty: 4.6 }
  ];
  /* per step: [dim others, packets, plane strength, ai strength, draft loop] */
  const EMPH = [[0, 1, 1, 1, 0], [1, 0, 0.35, 0.3, 0], [0.3, 1, 1.6, 0.5, 0], [0.35, 0, 0.7, 1.4, 1]];
  const E = EMPH[0].slice(), cam = Object.assign({}, STOPS[0]);
  const FOCUS = 31, DRAFT = 37;
  const colTop = k => colBase[k].clone().add(new THREE.Vector3(0, colH[k], 0));
  const labels = [...stage.querySelectorAll("[data-anchor]")];
  const anchorOf = {
    tenants: () => colTop(4), focus: () => colTop(FOCUS), draft: () => colTop(DRAFT),
    api: () => new THREE.Vector3(PLANE / 2, PLANE_Y, -PLANE / 2 + 2),
    shards: () => new THREE.Vector3(OFF + SH / 2, SHARD_H * 0.6, OFF - 1.2),
    ai: () => new THREE.Vector3(0.7, AI_Y + 0.3 + U.uAiFloat.value, 0)
  };

  let W = 1, H = 1, step = 0, clock = 0, introT = reduce ? 99 : 0, waiting = document.documentElement.classList.contains("first");
  let pitch = 0, tPitch = 0, yaw = 0, tYaw = 0, mouseIdle = 99;
  const mTarget = new THREE.Vector2(9, 9);
  let running = false, visible = true, last = performance.now(), firstFrame = true;
  const v = new THREE.Vector3();
  const INTRO_DONE = 2.7;
  if (waiting) addEventListener("sb:ready", () => { waiting = false; }, { once: true });
  setTimeout(() => { waiting = false; }, 2500);

  function resize() {
    const r = stage.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setSize(W, H, false);
    camera.aspect = W / H; U.uAspect.value = W / H;
    if (!running) frame(performance.now());
  }
  function placeCamera() {
    const aspect = W / H, wide = aspect >= 1.15;
    const fit = wide ? 1 : Math.min(1.9, 1.3 / aspect);
    const R = 40 * cam.r * fit;
    const polar = THREE.MathUtils.degToRad(cam.polar) + pitch;
    const az = THREE.MathUtils.degToRad(cam.az) + yaw + (reduce ? 0 : clock * 0.02);
    camera.position.set(R * Math.sin(polar) * Math.sin(az), cam.ty + R * Math.cos(polar), R * Math.sin(polar) * Math.cos(az));
    camera.lookAt(0, cam.ty, 0);
    if (wide) camera.setViewOffset(W, H, -W * (step === 0 ? 0.2 : 0.17), 0, W, H);
    else camera.setViewOffset(W, H, 0, -H * (step === 0 ? 0.2 : -0.1), W, H);
    camera.updateProjectionMatrix();
  }

  const pk = [];
  for (let i = 0; i < NPK; i++) pk.push({ t: -i * 0.4, col: 0, dur: 2.4, live: false });
  function update(dt, raw) {
    clock += dt;
    if (!reduce && !waiting) introT += Math.min(0.25, raw);
    U.uTime.value = clock; U.uIntro.value = introT;
    const k = reduce ? 1 : Math.min(1, dt * 2.6);
    for (const p in cam) cam[p] += (STOPS[step][p] - cam[p]) * k;
    for (let i = 0; i < 5; i++) E[i] += (EMPH[step][i] - E[i]) * k;
    pitch += (tPitch - pitch) * Math.min(1, dt * 3); yaw += (tYaw - yaw) * Math.min(1, dt * 3);

    /* the swirl follows the pointer, then fades so the particles settle back */
    mouseIdle += dt;
    U.uMouse.value.lerp(mTarget, Math.min(1, dt * 10));
    const want = mouseIdle < 0.12 ? 1 : Math.max(0, 1 - (mouseIdle - 0.12) / 1.1);
    U.uMouseAmt.value += (want - U.uMouseAmt.value) * Math.min(1, dt * 6);

    U.uDim.value = E[0]; U.uPlane.value = E[2]; U.uAI.value = E[3];
    U.uAiFloat.value = reduce ? 0 : Math.sin(clock * 1.1) * 0.12;
    if (!reduce) U.uAiSpin.value += dt * 0.45;

    /* step 3: draft line grows to one institution; it turns orange (proposed), then green (approved) */
    const ph = (clock % 3.4) / 3.4;
    U.uDraftAmt.value = E[4] * (ph < 0.3 ? 0 : ph < 0.9 ? 1 : 1 - (ph - 0.9) / 0.1);
    U.uDraftOk.value = ph < 0.62 ? 0 : 1;
    if (E[4] > 0.02) {
      const a = new THREE.Vector3(0, AI_Y - 0.6 + U.uAiFloat.value, 0), b = colTop(DRAFT);
      draftGeo.setFromPoints([a, a.clone().lerp(b, ease(Math.min(1, ph / 0.3)))]);
      draft.computeLineDistances();
      draftMat.opacity = E[4] * (ph < 0.9 ? 1 : 1 - (ph - 0.9) / 0.1);
      draft.visible = true;
    } else draft.visible = false;

    /* packets: column top, up to the plane, across to the core, down into the shards */
    const on = introT > INTRO_DONE && !reduce ? E[1] : 0;
    const arr = geo.attributes.position.array;
    pk.forEach((p, i) => {
      const o = (firstPk + i) * 3;
      if (on < 0.05) { arr[o + 1] = -1000; return; }
      p.t += dt;
      if (p.t < 0) { arr[o + 1] = -1000; p.live = false; return; }
      if (!p.live) { p.live = true; p.col = (Math.random() * 100) | 0; }
      const u = p.t / p.dur;
      if (u >= 1) { p.t = -Math.random() * 1.4; arr[o + 1] = -1000; p.live = false; return; }
      const s0 = colTop(p.col), l1 = PLANE_Y - s0.y, l2 = Math.hypot(s0.x, s0.z), l3 = PLANE_Y - 0.6, L = l1 + l2 + l3;
      let s = ease2(u) * L, q;
      if (s < l1) q = s0.clone().setY(s0.y + s);
      else if ((s -= l1) < l2) q = new THREE.Vector3(s0.x, PLANE_Y, s0.z).lerp(new THREE.Vector3(0, PLANE_Y, 0), s / l2);
      else q = new THREE.Vector3(0, PLANE_Y - (s - l2), 0);
      arr[o] = q.x; arr[o + 1] = q.y; arr[o + 2] = q.z;
    });
    geo.attributes.position.needsUpdate = true;
  }

  function project() {
    const done = introT > INTRO_DONE;
    labels.forEach(el => {
      const f = anchorOf[el.dataset.anchor]; if (!f) return;
      v.copy(f()).project(camera);
      const x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      const steps = (el.dataset.steps || "0").split(" ").map(Number);
      el.classList.toggle("on", done && steps.indexOf(step) > -1 && v.z < 1);
      const span = el.lastElementChild, w = span.offsetWidth + 36, roomR = W - x, roomL = x;
      const flip = el.dataset.side === "left" ? roomL >= w || roomL > roomR : !(roomR >= w) && roomL > roomR;
      el.classList.toggle("flip", flip);
      const over = flip ? w - roomL : w - roomR;
      span.style.transform = over > 0 ? `translateX(${flip ? over + 6 : -(over + 6)}px)` : "";
    });
  }

  let slow = 0, samples = 0;
  function frame(now) {
    const raw = Math.max(0, (now - last) / 1000), dt = Math.min(0.05, raw);
    last = now;
    update(dt, raw);
    placeCamera();
    renderer.render(scene, camera);
    project();
    if (firstFrame) { firstFrame = false; stage.classList.add("is-live"); }
    if (running && samples < 120) {
      samples++; if (dt > 0.028) slow++;
      if (samples === 120 && slow > 50) { renderer.setPixelRatio(1); U.uPixel.value = 1; resize(); }
    }
  }
  function loop(now) { if (!running) return; frame(now); requestAnimationFrame(loop); }
  function play() { if (running || reduce || !visible || document.hidden) return; running = true; last = performance.now(); requestAnimationFrame(loop); }
  function pause() { running = false; }

  /* pointer and touch both stir the field; a tap sends one swirl outward */
  function stir(e) {
    const r = stage.getBoundingClientRect();
    mTarget.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
    if (mouseIdle > 0.5) U.uMouse.value.copy(mTarget);
    mouseIdle = 0;
    if (!coarse) { tYaw = ((e.clientX - r.left) / r.width - 0.5) * 0.25; tPitch = ((e.clientY - r.top) / r.height - 0.5) * 0.08; }
    if (reduce) frame(performance.now());
  }
  hero.addEventListener("pointermove", stir, { passive: true });
  hero.addEventListener("pointerdown", stir, { passive: true });
  hero.addEventListener("pointerleave", () => { tYaw = 0; tPitch = 0; });

  hero.addEventListener("sb:step", e => { step = e.detail; if (reduce) frame(performance.now()); });
  step = Number(hero.getAttribute("data-step") || 0);

  new IntersectionObserver(es => { visible = es[0].isIntersecting; visible ? play() : pause(); }, { rootMargin: "80px" }).observe(stage);
  document.addEventListener("visibilitychange", () => (document.hidden ? pause() : play()));
  new ResizeObserver(resize).observe(stage);
  addEventListener("pagehide", () => { pause(); geo.dispose(); mat.dispose(); draftGeo.dispose(); draftMat.dispose(); grid.geometry.dispose(); grid.material.dispose(); renderer.dispose(); }, { once: true });

  window.__sbHero = { pause, play, skipIntro() { waiting = false; introT = 99; frame(performance.now()); }, frame: () => frame(performance.now()), count: N,
    centre(on) { placeCamera = on ? function () { const R = 40; camera.position.set(R * Math.sin(1) * Math.sin(0.73), 1.8 + R * Math.cos(1), R * Math.sin(1) * Math.cos(0.73)); camera.lookAt(0, 1.8, 0); camera.clearViewOffset(); camera.updateProjectionMatrix(); } : placeCamera; frame(performance.now()); } };

  resize();
  if (reduce) frame(performance.now()); else play();

  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function ease2(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function mulberry(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
}
