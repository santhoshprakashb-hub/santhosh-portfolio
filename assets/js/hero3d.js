/* hero3d.js — the architect's model in the hero.
   A physical-looking maquette of the platform Santhosh leads:
   100 columns (one per institution on netKampuss) standing on four PostgreSQL shards,
   a glass tenant-aware API plane above them, and an AI assistant that only proposes.
   Requests rise from a tenant, cross the API plane and drop through the tenant-context core.
   Scrolling pulls the model apart into an exploded axonometric view.
   Loaded as a module only when WebGL is available; the poster image stays as the fallback. */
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
  const small = () => innerWidth < 760;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) { return; }
  let dprCap = coarse ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, dprCap));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const INK = 0x161513, PAPER = 0xeae5db, SIGNAL = 0xff4a1c;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 200);

  /* ---------------- light: a warm studio key and a soft sky ---------------- */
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

  /* ground: only the shadow and a faint drafting grid, so the page paper shows through */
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
  const shardMat = new THREE.MeshStandardMaterial({ color: PAPER, roughness: 0.92, metalness: 0 });
  const edgeMat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.38 });
  const shardGeo = new THREE.BoxGeometry(SH, SHARD_H, SH);
  const shardEdges = new THREE.EdgesGeometry(shardGeo);
  const shards = [];
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(shardGeo, shardMat);
    m.castShadow = m.receiveShadow = true;
    g.add(m, new THREE.LineSegments(shardEdges, edgeMat));
    g.userData.home = new THREE.Vector3(sx * OFF, SHARD_H / 2, sz * OFF);
    g.position.copy(g.userData.home);
    model.add(g);
    shards.push(g);
  });

  /* ---------------- 100 tenant columns, 25 per shard ---------------- */
  const N = 100, PER = 5, STEP = 0.98, FOOT = 0.64;
  const colGeo = new THREE.BoxGeometry(FOOT, 1, FOOT);
  colGeo.translate(0, 0.5, 0);
  const colMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
  const cols = new THREE.InstancedMesh(colGeo, colMat, N);
  cols.castShadow = cols.receiveShadow = true;
  const base = [], heights = [], delay = [], shardOf = [];
  const rand = mulberry(20190107);
  let i = 0;
  shards.forEach((s, si) => {
    for (let a = 0; a < PER; a++) for (let b = 0; b < PER; b++) {
      const x = s.userData.home.x + (a - (PER - 1) / 2) * STEP;
      const z = s.userData.home.z + (b - (PER - 1) / 2) * STEP;
      base.push(new THREE.Vector3(x, SHARD_H, z));
      heights.push(0.45 + Math.pow(rand(), 1.6) * 2.5);
      delay.push(Math.hypot(x, z) / 9 * 0.9 + rand() * 0.25);
      shardOf.push(si);
      i++;
    }
  });
  const white = new THREE.Color(0xf7f4ee), warm = new THREE.Color(0xece6da), hot = new THREE.Color(SIGNAL);
  const baseColor = [];
  for (let k = 0; k < N; k++) { const c = (k * 7) % 5 === 0 ? warm.clone() : white.clone(); baseColor.push(c); cols.setColorAt(k, c); }
  const heat = new Float32Array(N);
  model.add(cols);

  /* ---------------- tenant-aware API plane ---------------- */
  const PLANE_Y = 4.5, PLANE = 12.6;
  const plane = new THREE.Group();
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(PLANE, 0.08, PLANE),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false })
  );
  plane.add(glass);
  plane.add(new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), new THREE.LineBasicMaterial({ color: SIGNAL, transparent: true, opacity: 0.85 })));
  const pg = new THREE.GridHelper(PLANE, 12, INK, INK);
  pg.material.transparent = true; pg.material.opacity = 0.1; pg.position.y = 0.045;
  plane.add(pg);
  plane.position.y = PLANE_Y;
  model.add(plane);

  /* tenant-context core: every request resolves its tenant here before touching a shard */
  const coreMat = new THREE.MeshBasicMaterial({ color: SIGNAL });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 12), coreMat);
  model.add(core);
  const ringGeo = new THREE.TorusGeometry(0.42, 0.025, 8, 48);
  const ring = new THREE.Mesh(ringGeo, coreMat);
  ring.rotation.x = Math.PI / 2;
  model.add(ring);

  /* ---------------- AI assistant: proposes, never commits ---------------- */
  const ai = new THREE.Group();
  const aiWire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.8)), new THREE.LineBasicMaterial({ color: SIGNAL }));
  const aiCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.34), new THREE.MeshStandardMaterial({ color: INK, roughness: 0.4 }));
  aiCore.castShadow = true;
  ai.add(aiWire, aiCore);
  model.add(ai);
  /* dotted tether from the assistant to the plane: the only way it can reach the data */
  const tetherGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -1, 0)]);
  const tether = new THREE.Line(tetherGeo, new THREE.LineDashedMaterial({ color: INK, dashSize: 0.12, gapSize: 0.12, transparent: true, opacity: 0.55 }));
  model.add(tether);

  /* ---------------- request packets ---------------- */
  const pktGeo = new THREE.SphereGeometry(0.1, 12, 10);
  const pktMat = new THREE.MeshBasicMaterial({ color: SIGNAL });
  const pkts = [];
  for (let k = 0; k < 12; k++) {
    const m = new THREE.Mesh(pktGeo, pktMat);
    m.visible = false;
    model.add(m);
    pkts.push({ m, t: -k * 0.42 - 0.6, col: 0, dur: 2.6, live: false });
  }

  /* ---------------- annotation anchors (HTML labels follow these) ---------------- */
  const labels = [...stage.querySelectorAll("[data-anchor]")];
  const anchorOf = {
    tenants: () => colTop(4),
    api: () => new THREE.Vector3(PLANE / 2, plane.position.y, -PLANE / 2 + 2),
    shards: () => new THREE.Vector3(shards[3].position.x + SH / 2, shards[3].position.y + 0.1, shards[3].position.z - 1.2),
    ai: () => ai.position.clone().add(new THREE.Vector3(0.7, 0.3, 0))
  };

  /* ---------------- state ---------------- */
  let W = 1, H = 1, explode = 0, explodeT = 0, intro = reduce ? 1 : 0;
  let yaw = 0, pitch = 0, tYaw = 0, tPitch = 0, drag = 0, dragV = 0, yawOffset = 0;
  let running = false, visible = true, last = performance.now(), clock = 0, firstFrame = true;
  const tmp = new THREE.Object3D(), v = new THREE.Vector3();

  function colTop(k) {
    const h = heights[k] * ease(clamp((intro * 1.9 - delay[k]) / 0.9, 0, 1));
    const s = shards[shardOf[k]];
    const dx = s.position.x - s.userData.home.x, dz = s.position.z - s.userData.home.z, dy = s.position.y - s.userData.home.y;
    return new THREE.Vector3(base[k].x + dx, base[k].y + dy + h + explode * 1.1, base[k].z + dz);
  }

  function resize() {
    const r = stage.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    if (!running) frame(performance.now());
  }

  function placeCamera() {
    const aspect = W / H;
    const fit = aspect < 1.15 ? 1.15 / aspect : 1;
    const R = 46 * Math.min(fit, 1.9) * (1 + explode * 0.08);
    const polar = THREE.MathUtils.degToRad(57 - explode * 8) + pitch;
    const az = THREE.MathUtils.degToRad(42) + yaw + drag;
    camera.position.set(R * Math.sin(polar) * Math.sin(az), R * Math.cos(polar), R * Math.sin(polar) * Math.cos(az));
    camera.lookAt(0, 2.2 + explode * 1.4, 0);
  }

  function update(dt) {
    clock += dt;
    if (!reduce) {
      intro = Math.min(1, intro + dt / 2.2);
      tYaw += dt * 0.035;
    }
    explode += (explodeT - explode) * Math.min(1, dt * 6);
    yaw += (tYaw + yawOffset - yaw) * Math.min(1, dt * 3);
    pitch += (tPitch - pitch) * Math.min(1, dt * 3);
    if (Math.abs(dragV) > 0.0001) { drag += dragV; dragV *= 0.92; }

    /* exploded view: shards part, columns lift off them, the plane and assistant float up */
    const e = explode;
    shards.forEach((s, si) => {
      const h = s.userData.home;
      const introSlide = reduce ? 1 : ease(clamp(intro * 1.6, 0, 1));
      s.position.set(h.x * (1 + e * 0.28) * (0.6 + 0.4 * introSlide), h.y, h.z * (1 + e * 0.28) * (0.6 + 0.4 * introSlide));
    });
    for (let k = 0; k < N; k++) {
      const s = shards[shardOf[k]];
      const dx = s.position.x - s.userData.home.x, dz = s.position.z - s.userData.home.z;
      const g = ease(clamp((intro * 1.9 - delay[k]) / 0.9, 0, 1));
      tmp.position.set(base[k].x + dx, base[k].y + e * 1.1, base[k].z + dz);
      tmp.scale.set(1, Math.max(0.0001, heights[k] * g), 1);
      tmp.updateMatrix();
      cols.setMatrixAt(k, tmp.matrix);
      if (heat[k] > 0) {
        heat[k] = Math.max(0, heat[k] - dt * 0.9);
        cols.setColorAt(k, baseColor[k].clone().lerp(hot, heat[k]));
      }
    }
    cols.instanceMatrix.needsUpdate = true;
    if (cols.instanceColor) cols.instanceColor.needsUpdate = true;

    const pIntro = reduce ? 1 : ease(clamp((intro - 0.35) / 0.65, 0, 1));
    plane.position.y = PLANE_Y + e * 2.6 + (1 - pIntro) * 3;
    plane.children.forEach(c => { if (c.material) c.material.opacity = (c === glass ? 0.2 : c === pg ? 0.1 : 0.85) * pIntro; });
    const top = plane.position.y, bottom = 0.25;
    core.scale.y = Math.max(0.001, (top - bottom) * pIntro);
    core.position.y = bottom + (top - bottom) * pIntro / 2;
    ring.position.y = top + 0.06;
    ring.scale.setScalar(1 + Math.sin(clock * 2.4) * 0.08);

    ai.position.set(0, top + 2.2 + e * 2.2 + (reduce ? 0 : Math.sin(clock * 1.1) * 0.12), 0);
    if (!reduce) { aiWire.rotation.y += dt * 0.45; aiCore.rotation.y -= dt * 0.6; }
    ai.scale.setScalar(Math.max(0.001, pIntro));
    tether.position.copy(ai.position);
    tether.scale.y = ai.position.y - top - 0.8;
    tether.position.y -= 0.8;
    tether.computeLineDistances();

    /* packets: tenant column top → straight up to the API plane → across to the core → down into the shards */
    if (!reduce && intro > 0.85) pkts.forEach(p => {
      p.t += dt;
      if (p.t < 0) { p.m.visible = false; p.live = false; return; }
      if (!p.live) { p.live = true; p.col = (Math.random() * N) | 0; heat[p.col] = 1; }
      const u = p.t / p.dur;
      if (u >= 1) { p.t = -Math.random() * 1.6; p.m.visible = false; p.live = false; return; }
      p.m.visible = true;
      const a = colTop(p.col), b = new THREE.Vector3(a.x, top, a.z), c = new THREE.Vector3(0, top, 0), d = new THREE.Vector3(0, 0.6, 0);
      const l1 = top - a.y, l2 = Math.hypot(a.x, a.z), l3 = top - 0.6, L = l1 + l2 + l3;
      let s = ease2(u) * L;
      if (s < l1) p.m.position.lerpVectors(a, b, s / l1);
      else if ((s -= l1) < l2) p.m.position.lerpVectors(b, c, s / l2);
      else p.m.position.lerpVectors(c, d, (s - l2) / l3);
    });
    else pkts.forEach(p => (p.m.visible = false));
  }

  function project() {
    const r = labels.length && stage.getBoundingClientRect();
    labels.forEach(el => {
      const f = anchorOf[el.dataset.anchor];
      if (!f) return;
      v.copy(f()).applyMatrix4(model.matrixWorld).project(camera);
      const x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      /* keep every label inside the stage: flip it to the other side of its leader line when needed */
      const span = el.lastElementChild, w = span.offsetWidth + 36;
      const roomR = W - x, roomL = x;
      let flip = el.dataset.side === "left" ? roomL >= w || roomL > roomR : !(roomR >= w) && roomL > roomR;
      el.classList.toggle("flip", flip);
      /* if neither side has room (narrow phones), slide the label back inside the stage */
      const over = flip ? w - roomL : w - roomR;
      span.style.transform = over > 0 ? `translateX(${flip ? over + 6 : -(over + 6)}px)` : "";
      el.classList.toggle("on", intro > 0.9 && v.z < 1);
    });
  }

  let slow = 0, samples = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    placeCamera();
    renderer.render(scene, camera);
    project();
    if (firstFrame) { firstFrame = false; stage.classList.add("live"); }
    /* adaptive quality: if the first two seconds run slow, drop resolution and soft shadows */
    if (running && samples < 120) {
      samples++; if (dt > 0.028) slow++;
      if (samples === 120 && slow > 50) {
        renderer.setPixelRatio(1);
        key.shadow.radius = 1;
        renderer.shadowMap.type = THREE.PCFShadowMap;
        renderer.shadowMap.needsUpdate = true;
        resize();
      }
    }
  }

  function loop(now) {
    if (!running) return;
    frame(now);
    requestAnimationFrame(loop);
  }
  function play() {
    if (running || reduce || !visible || document.hidden) return;
    running = true; last = performance.now();
    requestAnimationFrame(loop);
  }
  function pause() { running = false; }

  /* ---------------- input: cursor parallax and drag-to-turn (mouse only) ---------------- */
  if (!coarse && !reduce) {
    let down = null;
    stage.addEventListener("pointermove", e => {
      const r = stage.getBoundingClientRect();
      yawOffset = ((e.clientX - r.left) / r.width - 0.5) * 0.35;
      tPitch = ((e.clientY - r.top) / r.height - 0.5) * 0.12;
      if (down === null) return;
      const d = (e.clientX - down) * 0.006; down = e.clientX;
      drag += d; dragV = d * 0.6;
    });
    stage.addEventListener("pointerdown", e => { down = e.clientX; try { stage.setPointerCapture(e.pointerId); } catch (_) {} stage.classList.add("dragging"); });
    const up = () => { down = null; stage.classList.remove("dragging"); };
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
    stage.addEventListener("pointerleave", () => { tPitch = 0; yawOffset = 0; });
  }

  /* scroll drives the exploded view while the hero is on screen */
  const hero = stage.closest("section") || stage;
  function onScroll() {
    const r = hero.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, r.height * 0.75), 0, 1);
    explodeT = p;
    if (reduce) { explode = p; frame(performance.now()); }
  }
  addEventListener("scroll", onScroll, { passive: true });

  new IntersectionObserver(es => {
    visible = es[0].isIntersecting;
    visible ? play() : pause();
  }, { rootMargin: "80px" }).observe(stage);
  document.addEventListener("visibilitychange", () => (document.hidden ? pause() : play()));
  new ResizeObserver(resize).observe(stage);

  /* expose a hook for screenshots and tests: render a given moment without the clock */
  window.__sbHero = { setExplode(x) { explodeT = explode = x; frame(performance.now()); }, pause, play };

  resize();
  onScroll();
  if (reduce) { intro = 1; frame(performance.now()); } else play();

  /* helpers */
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function ease2(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function mulberry(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
}
