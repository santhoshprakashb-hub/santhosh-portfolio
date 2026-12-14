/* hero3d.js: the architect's model in the hero, built as a short story.
   On load: one grey block (the decade-old PHP/.NET suite) splits into 100 isolated tenant columns,
   one per institution on netKampuss, standing on four PostgreSQL shards. Then the tenant-aware API
   plane settles above them and the AI assistant appears above that.
   On scroll (the hero is pinned): the camera walks through three steps, highlighting one layer each:
     1 tenancy: one institution lit, the rest dimmed
     2 the API: every request crosses one plane and drops through the tenant-context core
     3 the AI: the assistant drafts a change, a person approves it, and only then is it written
   Bundle with esbuild into hero3d.bundle.js (see README). The poster image is the fallback. */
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

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const INK = 0x161513, PAPER = 0xeae5db, SIGNAL = 0xff4a1c, OK = 0x2f9e5b;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 200);

  /* light: a warm studio key, a soft sky and a faint rim */
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfc6b6, 1.55));
  const key = new THREE.DirectionalLight(0xfff1e2, 2.4);
  key.position.set(-9, 17, 11);
  key.castShadow = true;
  key.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 });
  key.shadow.bias = -0.0004;
  key.shadow.radius = 5;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd9c9, 0.55);
  rim.position.set(10, 6, -8);
  scene.add(rim);

  const model = new THREE.Group();
  scene.add(model);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.13 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const grid = new THREE.GridHelper(40, 40, INK, INK);
  grid.material.transparent = true;
  grid.material.opacity = 0.06;
  grid.position.y = 0.001;
  scene.add(grid);

  /* ---------------- four shards ---------------- */
  const SH = 5.4, GAP = 0.55, OFF = SH / 2 + GAP / 2, SHARD_H = 0.9;
  const shardGeo = new THREE.BoxGeometry(SH, SHARD_H, SH);
  const shardEdges = new THREE.EdgesGeometry(shardGeo);
  const shards = [];
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: PAPER, roughness: 0.92 });
    const m = new THREE.Mesh(shardGeo, mat);
    m.castShadow = m.receiveShadow = true;
    const e = new THREE.LineSegments(shardEdges, new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.38 }));
    g.add(m, e);
    g.position.set(sx * OFF, SHARD_H / 2, sz * OFF);
    g.userData = { mat, edge: e.material };
    model.add(g);
    shards.push(g);
  });

  /* ---------------- 100 tenant columns ---------------- */
  const N = 100, PER = 5, STEP = 0.98, FOOT = 0.64, MONO_H = 2.5;
  /* in the legacy block the columns close up into one solid mass: spacing shrinks to K_LOCAL,
     each column widens to fill it, and the four groups move in until they touch */
  const K_LOCAL = 0.75, WIDEN = (STEP * K_LOCAL) / FOOT, K_GROUP = (2 * STEP * K_LOCAL + FOOT * WIDEN / 2) / OFF;
  const colGeo = new THREE.BoxGeometry(FOOT, 1, FOOT);
  colGeo.translate(0, 0.5, 0);
  const cols = new THREE.InstancedMesh(colGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }), N);
  cols.castShadow = cols.receiveShadow = true;
  const base = [], heights = [], delay = [], shardOf = [];
  const rand = mulberry(20190107);
  const TIERS = [0.75, 1.15, 1.6];
  shards.forEach((s, si) => {
    for (let a = 0; a < PER; a++) for (let b = 0; b < PER; b++) {
      const x = s.position.x + (a - (PER - 1) / 2) * STEP;
      const z = s.position.z + (b - (PER - 1) / 2) * STEP;
      base.push(new THREE.Vector3(x, SHARD_H, z));
      heights.push(TIERS[(rand() * 3) | 0]);
      delay.push(Math.hypot(x, z) / 8 * 0.45 + rand() * 0.12);
      shardOf.push(si);
    }
  });
  model.add(cols);
  const C = {
    white: new THREE.Color(0xf7f4ee), legacy: new THREE.Color(0xcdc7bc), dim: new THREE.Color(0xdcd6ca),
    hot: new THREE.Color(SIGNAL), ok: new THREE.Color(OK)
  };
  const tmpC = new THREE.Color();
  const heat = new Float32Array(N);
  const FOCUS = 31;              /* the institution lit in step 1 */
  const DRAFT = 37;              /* the institution the assistant drafts a change for in step 3 */

  /* ---------------- tenant-aware API plane and tenant-context core ---------------- */
  const PLANE_Y = 3.6, PLANE = 12.6;
  const plane = new THREE.Group();
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, transparent: true, opacity: 0.2, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.BoxGeometry(PLANE, 0.08, PLANE), glassMat);
  const planeEdge = new THREE.LineBasicMaterial({ color: SIGNAL, transparent: true, opacity: 0.85 });
  const pg = new THREE.GridHelper(PLANE, 12, INK, INK);
  pg.material.transparent = true; pg.position.y = 0.045;
  plane.add(glass, new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), planeEdge), pg);
  model.add(plane);
  const coreMat = new THREE.MeshBasicMaterial({ color: SIGNAL, transparent: true });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 12), coreMat);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 8, 48), coreMat);
  ring.rotation.x = Math.PI / 2;
  model.add(core, ring);

  /* ---------------- AI assistant ---------------- */
  const ai = new THREE.Group();
  const aiWireMat = new THREE.LineBasicMaterial({ color: SIGNAL, transparent: true });
  const aiWire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.8)), aiWireMat);
  const aiCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.34), new THREE.MeshStandardMaterial({ color: INK, roughness: 0.4 }));
  aiCore.castShadow = true;
  ai.add(aiWire, aiCore);
  model.add(ai);
  const tetherMat = new THREE.LineDashedMaterial({ color: INK, dashSize: 0.12, gapSize: 0.12, transparent: true, opacity: 0.55 });
  const tether = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -1, 0)]), tetherMat);
  model.add(tether);
  /* the draft: a dashed line from the assistant down to one institution, only in step 3 */
  const draftGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const draftMat = new THREE.LineDashedMaterial({ color: SIGNAL, dashSize: 0.16, gapSize: 0.1, transparent: true, opacity: 0 });
  const draft = new THREE.Line(draftGeo, draftMat);
  model.add(draft);

  /* ---------------- request packets ---------------- */
  const pktGeo = new THREE.SphereGeometry(0.1, 12, 10);
  const pktMat = new THREE.MeshBasicMaterial({ color: SIGNAL, transparent: true });
  const pkts = [];
  for (let k = 0; k < 12; k++) {
    const m = new THREE.Mesh(pktGeo, pktMat);
    m.visible = false;
    model.add(m);
    pkts.push({ m, t: -k * 0.42, col: 0, dur: 2.4, live: false });
  }

  /* ---------------- the story: one camera stop and one emphasis per step ---------------- */
  const STOPS = [
    { az: 42, polar: 57, r: 1.0, ty: 1.8 },   /* overview */
    { az: 26, polar: 58, r: 0.86, ty: 1.4 },  /* tenancy */
    { az: 58, polar: 50, r: 0.98, ty: 3.0 },  /* the API */
    { az: 38, polar: 46, r: 0.78, ty: 4.6 }   /* the AI */
  ];
  /* emphasis targets per step: [dim others, packets, plane strength, ai strength, draft loop] */
  const EMPH = [
    [0, 1, 1, 1, 0],
    [1, 0, 0.35, 0.3, 0],
    [0.35, 1, 1.6, 0.5, 0],
    [0.35, 0, 0.7, 1.3, 1]
  ];
  const E = EMPH[0].slice();
  const cam = Object.assign({}, STOPS[0]);

  const labels = [...stage.querySelectorAll("[data-anchor]")];
  const anchorOf = {
    legacy: () => new THREE.Vector3(OFF * K_GROUP, SHARD_H + MONO_H, -OFF * K_GROUP),
    tenants: () => colTop(4),
    focus: () => colTop(FOCUS),
    api: () => new THREE.Vector3(PLANE / 2, plane.position.y, -PLANE / 2 + 2),
    shards: () => new THREE.Vector3(shards[3].position.x + SH / 2, SHARD_H * 0.6, shards[3].position.z - 1.2),
    ai: () => ai.position.clone().add(new THREE.Vector3(0.7, 0.3, 0)),
    draft: () => colTop(DRAFT)
  };

  /* ---------------- state ---------------- */
  let W = 1, H = 1, step = 0, introT = reduce ? 99 : 0, clock = 0;
  let pitch = 0, tPitch = 0, yawOffset = 0, drag = 0, dragV = 0;
  let noOffset = false, running = false, visible = true, last = performance.now(), firstFrame = true;
  const tmp = new THREE.Object3D(), v = new THREE.Vector3();
  const colY = new Float32Array(N), colH = new Float32Array(N), colX = new Float32Array(N), colZ = new Float32Array(N);

  /* intro timeline, seconds: hold the legacy block, split it, then the plane and assistant arrive */
  const HOLD = 0.9, SPLIT = 1.5, PLANE_IN = [2.0, 2.9], AI_IN = [2.6, 3.3], DONE = 3.3;
  const introDone = () => introT >= DONE;
  function splitOf(k) { return ease(clamp((introT - HOLD - delay[k]) / SPLIT, 0, 1)); }

  function colTop(k) { return new THREE.Vector3(colX[k], colY[k] + colH[k], colZ[k]); }

  function resize() {
    const r = stage.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    if (!running) frame(performance.now());
  }

  /* wide screens keep the model on the right of the copy; tall ones put it under the copy */
  function placeCamera() {
    const aspect = W / H, wide = aspect >= 1.15;
    const fit = wide ? 1 : Math.min(1.9, 1.3 / aspect);
    const R = 40 * cam.r * fit;
    const polar = THREE.MathUtils.degToRad(cam.polar) + pitch;
    const az = THREE.MathUtils.degToRad(cam.az) + yawOffset + drag;
    camera.position.set(R * Math.sin(polar) * Math.sin(az), cam.ty + R * Math.cos(polar), R * Math.sin(polar) * Math.cos(az));
    camera.lookAt(0, cam.ty, 0);
    if (noOffset) camera.clearViewOffset();
    else if (wide) camera.setViewOffset(W, H, -W * (step === 0 ? 0.2 : 0.17), 0, W, H);
    else camera.setViewOffset(W, H, 0, -H * (step === 0 ? 0.2 : -0.1), W, H);
    camera.updateProjectionMatrix();
  }

  function update(dt) {
    clock += dt;
    if (!reduce) introT += dt;
    const k = reduce ? 1 : Math.min(1, dt * 2.6);
    for (const p in cam) cam[p] += (STOPS[step][p] - cam[p]) * k;
    for (let i = 0; i < 5; i++) E[i] += (EMPH[step][i] - E[i]) * k;
    pitch += (tPitch - pitch) * Math.min(1, dt * 3);
    if (Math.abs(dragV) > 0.0001) { drag += dragV; dragV *= 0.92; }
    else drag *= reduce ? 0 : 1 - Math.min(1, dt * 0.6); /* drift back so every step frames as designed */

    /* columns: squeezed into one grey block at first, then out to their own places */
    for (let i = 0; i < N; i++) {
      const q = splitOf(i), sc = shards[shardOf[i]].position;
      const lx = sc.x * K_GROUP + (base[i].x - sc.x) * K_LOCAL, lz = sc.z * K_GROUP + (base[i].z - sc.z) * K_LOCAL;
      colX[i] = lx + (base[i].x - lx) * q; colZ[i] = lz + (base[i].z - lz) * q; colY[i] = base[i].y;
      colH[i] = MONO_H + (heights[i] - MONO_H) * q;
      const wxz = WIDEN + (1 - WIDEN) * q;
      tmp.position.set(colX[i], colY[i], colZ[i]);
      tmp.scale.set(wxz, colH[i], wxz);
      tmp.updateMatrix();
      cols.setMatrixAt(i, tmp.matrix);
      tmpC.copy(C.legacy).lerp(C.white, q);
      if (introDone()) tmpC.lerp(C.dim, E[0] * (i === FOCUS ? 0 : 1));
      if (i === FOCUS) tmpC.lerp(C.hot, clamp((1 - Math.abs(step - 1)) * 1, 0, 1) * (introDone() ? 1 : 0));
      if (heat[i] > 0) { heat[i] = Math.max(0, heat[i] - dt * 0.9); tmpC.lerp(C.hot, heat[i]); }
      if (i === DRAFT && E[4] > 0.05) {
        const ph = (clock % 3.4) / 3.4;
        const c = ph < 0.3 ? 0 : ph < 0.62 ? 0.6 + 0.4 * Math.sin((ph - 0.3) * 40) : ph < 0.9 ? 1 : 0;
        tmpC.lerp(ph < 0.62 ? C.hot : C.ok, c * E[4]);
      }
      cols.setColorAt(i, tmpC);
    }
    cols.instanceMatrix.needsUpdate = true;
    cols.instanceColor.needsUpdate = true;

    shards.forEach((s, si) => {
      const lit = si === 1 ? 0 : E[0];
      s.userData.mat.color.setHex(PAPER).lerp(C.dim, lit * 0.6);
      s.userData.edge.opacity = 0.38 * (1 - lit * 0.5);
    });

    const pIn = reduce ? 1 : ease(clamp((introT - PLANE_IN[0]) / (PLANE_IN[1] - PLANE_IN[0]), 0, 1));
    const aIn = reduce ? 1 : ease(clamp((introT - AI_IN[0]) / (AI_IN[1] - AI_IN[0]), 0, 1));
    plane.position.y = PLANE_Y + (1 - pIn) * 3;
    const ps = Math.min(1.6, E[2]);
    glassMat.opacity = 0.2 * pIn * (0.5 + 0.5 * ps);
    planeEdge.opacity = Math.min(1, 0.85 * pIn * ps);
    pg.material.opacity = 0.1 * pIn * ps;
    const top = plane.position.y, bottom = 0.25;
    core.scale.y = Math.max(0.001, (top - bottom) * pIn);
    core.position.y = bottom + (top - bottom) * pIn / 2;
    coreMat.opacity = pIn * Math.min(1, 0.4 + 0.6 * ps);
    ring.position.y = top + 0.06;
    ring.scale.setScalar(Math.max(0.001, pIn) * (1 + (reduce ? 0 : Math.sin(clock * 2.4) * 0.08)));

    ai.position.set(0, top + 2.3 + (reduce ? 0 : Math.sin(clock * 1.1) * 0.12), 0);
    if (!reduce) { aiWire.rotation.y += dt * 0.45; aiCore.rotation.y -= dt * 0.6; }
    ai.scale.setScalar(Math.max(0.001, aIn) * (0.85 + 0.15 * Math.min(1.3, E[3])));
    aiWireMat.opacity = Math.min(1, 0.35 + 0.65 * E[3]);
    tether.position.copy(ai.position); tether.position.y -= 0.8;
    tether.scale.y = Math.max(0.001, ai.position.y - top - 0.8) * aIn;
    tether.computeLineDistances();

    /* step 3: the draft line grows down to one institution; the column turns orange (proposed),
       then green (a person approved it), then the loop starts again */
    if (E[4] > 0.02) {
      const ph = (clock % 3.4) / 3.4, grow = clamp(ph / 0.3, 0, 1);
      const a = ai.position.clone().add(new THREE.Vector3(0, -0.6, 0)), b = colTop(DRAFT);
      const end = a.clone().lerp(b, ease(grow));
      draftGeo.setFromPoints([a, end]);
      draft.computeLineDistances();
      draftMat.opacity = E[4] * (ph < 0.9 ? 1 : 1 - (ph - 0.9) / 0.1);
      draft.visible = true;
    } else draft.visible = false;

    /* packets: column top, up to the API plane, across to the core, down into the shards */
    const pOn = introDone() && !reduce ? E[1] : 0;
    pktMat.opacity = pOn;
    pkts.forEach(p => {
      if (pOn < 0.02) { p.m.visible = false; return; }
      p.t += dt;
      if (p.t < 0) { p.m.visible = false; p.live = false; return; }
      if (!p.live) { p.live = true; p.col = (Math.random() * N) | 0; heat[p.col] = 0.9 * pOn; }
      const u = p.t / p.dur;
      if (u >= 1) { p.t = -Math.random() * 1.4; p.m.visible = false; p.live = false; return; }
      p.m.visible = true;
      const s0 = colTop(p.col), s1 = new THREE.Vector3(s0.x, top, s0.z), s2 = new THREE.Vector3(0, top, 0), s3 = new THREE.Vector3(0, 0.6, 0);
      const l1 = Math.max(0.01, top - s0.y), l2 = Math.hypot(s0.x, s0.z), l3 = top - 0.6, L = l1 + l2 + l3;
      let s = ease2(u) * L;
      if (s < l1) p.m.position.lerpVectors(s0, s1, s / l1);
      else if ((s -= l1) < l2) p.m.position.lerpVectors(s1, s2, s / l2);
      else p.m.position.lerpVectors(s2, s3, (s - l2) / l3);
    });
  }

  /* HTML labels follow their anchors; each label belongs to the steps it explains */
  function project() {
    labels.forEach(el => {
      const f = anchorOf[el.dataset.anchor];
      if (!f) return;
      v.copy(f()).project(camera);
      const x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      const steps = (el.dataset.steps || "0").split(" ").map(Number);
      const show = el.dataset.anchor === "legacy" ? introT > 0.2 && introT < HOLD + 0.5 : introDone() && steps.indexOf(step) > -1;
      el.classList.toggle("on", show && v.z < 1);
      const span = el.lastElementChild, w = span.offsetWidth + 36;
      const roomR = W - x, roomL = x;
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
    /* the intro follows real time, so a slow device still finishes it on schedule */
    if (!reduce) introT += Math.min(0.25, raw) - dt;
    update(dt);
    placeCamera();
    renderer.render(scene, camera);
    project();
    if (firstFrame) { firstFrame = false; stage.classList.add("is-live"); }
    /* adaptive quality: if the first two seconds run slow, drop resolution and soft shadows */
    if (running && samples < 120) {
      samples++; if (dt > 0.028) slow++;
      if (samples === 120 && slow > 50) {
        renderer.setPixelRatio(1);
        key.shadow.radius = 1;
        renderer.shadowMap.type = THREE.PCFShadowMap;
        resize();
      }
    }
  }
  function loop(now) { if (!running) return; frame(now); requestAnimationFrame(loop); }
  function play() {
    if (running || reduce || !visible || document.hidden) return;
    running = true; last = performance.now();
    requestAnimationFrame(loop);
  }
  function pause() { running = false; }

  /* cursor parallax and drag-to-turn, mouse only */
  if (!coarse && !reduce) {
    let down = null;
    stage.addEventListener("pointermove", e => {
      const r = stage.getBoundingClientRect();
      yawOffset = ((e.clientX - r.left) / r.width - 0.5) * 0.3;
      tPitch = ((e.clientY - r.top) / r.height - 0.5) * 0.1;
      if (down === null) return;
      const d = (e.clientX - down) * 0.006; down = e.clientX;
      drag += d; dragV = d * 0.6;
    });
    stage.addEventListener("pointerdown", e => { if (e.target.closest("a,button")) return; down = e.clientX; try { stage.setPointerCapture(e.pointerId); } catch (_) {} stage.classList.add("dragging"); });
    const up = () => { down = null; stage.classList.remove("dragging"); };
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
    stage.addEventListener("pointerleave", () => { tPitch = 0; yawOffset = 0; });
  }

  /* the step comes from site.js, which owns the pinned scroll; it fires "sb:step" */
  hero.addEventListener("sb:step", e => {
    step = e.detail;
    if (reduce) frame(performance.now());
  });
  step = Number(hero.getAttribute("data-step") || 0);

  new IntersectionObserver(es => { visible = es[0].isIntersecting; visible ? play() : pause(); }, { rootMargin: "80px" }).observe(stage);
  document.addEventListener("visibilitychange", () => (document.hidden ? pause() : play()));
  new ResizeObserver(resize).observe(stage);

  /* test hook: render a given moment without waiting for the clock */
  window.__sbHero = { pause, play, skipIntro() { introT = 99; frame(performance.now()); },
    centre(on) { noOffset = !!on; frame(performance.now()); }, frame: () => frame(performance.now()) };

  resize();
  if (reduce) frame(performance.now()); else play();

  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function ease2(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function mulberry(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
}
