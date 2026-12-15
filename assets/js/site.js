/* site.js: everything except the WebGL scenes.
   The pages are complete without it; this adds the opening, navigation state, the pinned hero
   steps, the sideways project reel, kinetic type, the cursor, tabs, the constellation and the menus. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement, body = doc.body;
  var mq = function (q) { return window.matchMedia && matchMedia(q).matches; };
  var reduce = mq("(prefers-reduced-motion: reduce)");
  var fine = mq("(pointer: fine)");
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var script = doc.currentScript || $('script[src*="site.js"]');
  var base = (script && script.getAttribute("data-base")) || "";
  var clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };

  /* ------------------------------------------------ toast and copy */
  var toastEl = $("#toast"), toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("on"); }, 2200);
  }
  function copy(text, btn) {
    function done(ok) {
      toast(ok ? "Copied " + text : "Press Ctrl C to copy");
      if (btn && ok) { var s = $("span", btn) || btn, o = s.textContent; s.textContent = "Copied"; setTimeout(function () { s.textContent = o; }, 1800); }
    }
    function fallback() {
      try { var t = doc.createElement("textarea"); t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0"; body.appendChild(t); t.select(); var ok = doc.execCommand("copy"); t.remove(); return ok; } catch (e) { return false; }
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallback()); });
    else done(fallback());
  }
  $$("[data-copy]").forEach(function (b) { b.addEventListener("click", function () { copy(b.getAttribute("data-copy"), b); }); });

  /* ------------------------------------------------ opening: your name in Tamil, then Latin (first visit only) */
  var loader = $(".loader");
  function ready() { root.classList.remove("first"); try { window.dispatchEvent(new Event("sb:ready")); } catch (e) {} }
  if (loader && root.classList.contains("first")) {
    try { sessionStorage.setItem("sb-seen", "1"); } catch (e) {}
    var latin = $("[data-scramble]", loader), target = latin.textContent, glyphs = "சநதஷகமபரலவ01/\\";
    var t0 = performance.now(), DUR = 1150;
    (function tick(now) {
      var p = clamp((now - t0) / DUR, 0, 1);
      loader.style.setProperty("--p", p.toFixed(3));
      var shown = Math.floor(p * 1.4 * target.length);
      latin.textContent = target.split("").map(function (c, i) { return i < shown || c === " " ? c : glyphs[(Math.random() * glyphs.length) | 0]; }).join("");
      if (p < 1) return requestAnimationFrame(tick);
      latin.textContent = target;
      loader.classList.add("out");
      setTimeout(ready, 420);
    })(t0);
  } else ready();

  /* ------------------------------------------------ header tone, station rail, menu "you are here" */
  var hdr = $("#hdr"), rail = $(".rail");
  var railLinks = rail ? $$("a", rail) : [];
  var stations = railLinks.map(function (a) { return $(a.getAttribute("href")); });
  var sheetLinks = $$(".sheet nav a");
  function toneAt(y) {
    var els = doc.elementsFromPoint ? doc.elementsFromPoint(innerWidth / 2, y) : [];
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (e.closest && e.closest(".hdr, .rail, .blob, .sheet")) continue;
      var sec = e.closest && e.closest(".paper, .night, .hero, .work, .contact, .cs-next");
      if (sec) return sec.classList.contains("paper") ? "paper" : "night";
    }
    return "night";
  }
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      hdr.classList.toggle("solid", scrollY > 24);
      hdr.classList.toggle("on-paper", toneAt(36) === "paper");
      if (rail) {
        rail.classList.toggle("on-paper", toneAt(innerHeight / 2) === "paper");
        var cur = 0;
        stations.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= innerHeight * 0.4) cur = i; });
        railLinks.forEach(function (a, i) {
          a.classList.toggle("here", i === cur); a.classList.toggle("past", i < cur);
          if (i === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        });
        var id = stations[cur] && stations[cur].id;
        sheetLinks.forEach(function (a) { a.classList.toggle("here", a.getAttribute("href").split("#")[1] === id); });
      }
      story(); reel();
    });
  }
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);

  /* ------------------------------------------------ menu */
  var sheet = $("#sheet"), menuBtn = $("#menuBtn"), sheetClose = $("#sheetClose");
  function setSheet(open) {
    sheet.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    body.style.overflow = open ? "hidden" : "";
    if (open) setTimeout(function () { sheetClose.focus(); }, 60); else menuBtn.focus({ preventScroll: true });
  }
  function trap(e, box) {
    var f = $$("a[href], button:not([disabled]), input", box).filter(function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    if (e.shiftKey && doc.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && doc.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }
  if (sheet && menuBtn) {
    menuBtn.addEventListener("click", function () { setSheet(true); });
    sheetClose.addEventListener("click", function () { setSheet(false); });
    $$("a", sheet).forEach(function (a) { a.addEventListener("click", function () { if (a.getAttribute("href").indexOf("#") > -1) setSheet(false); }); });
    sheet.addEventListener("keydown", function (e) { if (e.key === "Escape") setSheet(false); if (e.key === "Tab") trap(e, sheet); });
  }

  /* ------------------------------------------------ hero story: the pinned section's scroll picks the step */
  var hero = $("[data-hero]"), stepNow = -1, STOPS = [0, 0.22, 0.5, 0.78];
  function pinned(el) { return el && getComputedStyle(el).position === "sticky"; }
  function story() {
    if (!hero || !pinned($(".hero-pin", hero))) return;
    var r = hero.getBoundingClientRect(), span = Math.max(1, r.height - innerHeight);
    var p = clamp(-r.top / span, 0, 1), st = 0;
    for (var i = 1; i < STOPS.length; i++) if (p >= STOPS[i]) st = i;
    if (st === stepNow) return;
    stepNow = st;
    hero.setAttribute("data-step", String(st));
    $$(".story-nav button", hero).forEach(function (b) {
      if (Number(b.getAttribute("data-go")) === st) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    });
    try { hero.dispatchEvent(new CustomEvent("sb:step", { detail: st })); } catch (e) {}
  }
  if (hero) $$(".story-nav button", hero).forEach(function (b) {
    b.addEventListener("click", function () {
      var st = Number(b.getAttribute("data-go")), top = hero.getBoundingClientRect().top + scrollY;
      var span = hero.offsetHeight - innerHeight, mid = (STOPS[st] + (STOPS[st + 1] || 1)) / 2;
      scrollTo({ top: top + span * mid, behavior: reduce ? "auto" : "smooth" });
    });
  });

  /* ------------------------------------------------ work reel: vertical scroll moves the panels sideways while pinned */
  var reelEl = $("[data-reel]"), track = reelEl && $(".reel-track", reelEl), reelN = reelEl && $("[data-reel-n]", reelEl);
  function reel() {
    if (!reelEl) return;
    var pin = $(".reel-pin", reelEl);
    if (!pinned(pin)) { track.style.removeProperty("--x"); return; }
    var r = reelEl.getBoundingClientRect(), span = Math.max(1, r.height - innerHeight);
    var p = clamp(-r.top / span, 0, 1), max = track.scrollWidth - pin.clientWidth;
    track.style.setProperty("--x", (p * max).toFixed(1));
    pin.style.setProperty("--rp", p.toFixed(3));
    var n = $$(".panel", track).length;
    if (reelN) reelN.textContent = String(Math.min(n, Math.round(p * (n - 1)) + 1));
  }
  /* keyboard users tab into a panel that is off to the side: bring it into view */
  if (reelEl) $$(".panel", reelEl).forEach(function (a, i, all) {
    a.addEventListener("focus", function () {
      if (!pinned($(".reel-pin", reelEl))) return;
      var top = reelEl.getBoundingClientRect().top + scrollY, span = reelEl.offsetHeight - innerHeight;
      scrollTo({ top: top + span * (i / Math.max(1, all.length - 1)), behavior: "auto" });
    });
  });

  /* ------------------------------------------------ kinetic type
     1. scroll speed widens display headings a little (CSS reads --vel)
     2. the hero headline is set letter by letter: letters open from condensed on load,
        and widen near the cursor */
  if (!reduce) {
    var lastY = scrollY, vel = 0, velOn = false;
    var velTick = function () {
      var dy = Math.abs(scrollY - lastY); lastY = scrollY;
      vel += (clamp(dy / 60, 0, 1) - vel) * 0.18;
      root.style.setProperty("--vel", vel.toFixed(3));
      if (vel > 0.003) requestAnimationFrame(velTick); else { velOn = false; root.style.setProperty("--vel", "0"); }
    };
    addEventListener("scroll", function () { if (!velOn) { velOn = true; requestAnimationFrame(velTick); } }, { passive: true });
  }
  var kin = $("[data-kinetic]");
  if (kin) {
    var text = kin.textContent.trim();
    kin.setAttribute("aria-label", text);
    kin.innerHTML = text.split(" ").map(function (w) {
      return '<span style="display:inline-block;white-space:nowrap" aria-hidden="true">' + w.split("").map(function (c) { return '<span class="ch">' + c + "</span>"; }).join("") + "</span>";
    }).join(" ");
    var chars = $$(".ch", kin);
    if (!reduce) {
      chars.forEach(function (c, i) { c.style.setProperty("--w", "52%"); c.style.transitionDelay = (0.25 + i * 0.018) + "s"; });
      var openUp = function () { requestAnimationFrame(function () { chars.forEach(function (c) { c.style.setProperty("--w", "80%"); }); setTimeout(function () { chars.forEach(function (c) { c.style.transitionDelay = "0s"; }); }, 1600); }); };
      if (root.classList.contains("first")) addEventListener("sb:ready", openUp, { once: true }); else openUp();
      if (fine) {
        var rects = null, kinRaf = 0, mx = 0, my = 0;
        var measure = function () { rects = chars.map(function (c) { var r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); };
        addEventListener("resize", function () { rects = null; });
        addEventListener("scroll", function () { rects = null; }, { passive: true });
        var paint = function () {
          kinRaf = 0;
          if (!rects) measure();
          chars.forEach(function (c, i) {
            var d = Math.hypot(rects[i][0] - mx, rects[i][1] - my);
            c.style.setProperty("--w", (80 + 34 * Math.exp(-(d * d) / (2 * 90 * 90))).toFixed(1) + "%");
          });
        };
        hero.addEventListener("pointermove", function (e) { mx = e.clientX; my = e.clientY; if (!kinRaf) kinRaf = requestAnimationFrame(paint); });
        hero.addEventListener("pointerleave", function () { chars.forEach(function (c) { c.style.setProperty("--w", "80%"); }); });
      }
    }
  }

  /* ------------------------------------------------ cursor: a soft trailing blob, magnetic buttons, tilting lab cards */
  if (fine && !reduce) {
    root.classList.add("has-blob");
    var blob = $(".blob"), label = $(".blob-label"), dots = blob ? $$("circle", blob) : [];
    var px = innerWidth / 2, py = innerHeight / 2, pts = dots.map(function () { return [px, py]; }), big = 1, bigT = 1, raf = 0, idle = 0;
    var loop = function () {
      raf = 0;
      var moving = false;
      pts.forEach(function (p, i) {
        var tx = i === 0 ? px : pts[i - 1][0], ty = i === 0 ? py : pts[i - 1][1], k = i === 0 ? 0.35 : 0.42;
        var nx = p[0] + (tx - p[0]) * k, ny = p[1] + (ty - p[1]) * k;
        if (Math.abs(nx - p[0]) + Math.abs(ny - p[1]) > 0.1) moving = true;
        p[0] = nx; p[1] = ny;
      });
      big += (bigT - big) * 0.2;
      dots.forEach(function (d, i) { d.setAttribute("cx", pts[i][0].toFixed(1)); d.setAttribute("cy", pts[i][1].toFixed(1)); });
      dots[0].setAttribute("r", (9 * big).toFixed(1));
      if (label.classList.contains("on")) label.style.left = pts[0][0] + "px", label.style.top = pts[0][1] + "px";
      if (moving || Math.abs(bigT - big) > 0.01) raf = requestAnimationFrame(loop);
    };
    addEventListener("pointermove", function (e) {
      px = e.clientX; py = e.clientY;
      var t = e.target.closest ? e.target.closest("a, button, [data-cursor], .chip") : null;
      var lab = t && t.closest("[data-cursor]");
      bigT = lab ? 0.2 : t ? 2.6 : 1;
      if (lab) { label.textContent = lab.getAttribute("data-cursor"); label.classList.add("on"); } else label.classList.remove("on");
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    doc.addEventListener("pointerleave", function () { label.classList.remove("on"); });

    $$("[data-magnetic]").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
        el.style.transform = "translate(" + (x * 0.22).toFixed(1) + "px," + (y * 0.3).toFixed(1) + "px)";
      });
      el.addEventListener("pointerleave", function () { el.style.transition = "transform .5s cubic-bezier(.22,.8,.24,1)"; el.style.transform = ""; setTimeout(function () { el.style.transition = ""; }, 500); });
    });
    $$("[data-tilt]").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--ty", (x * 6).toFixed(2) + "deg"); el.style.setProperty("--tx", (-y * 5).toFixed(2) + "deg");
      });
      el.addEventListener("pointerleave", function () { el.style.removeProperty("--tx"); el.style.removeProperty("--ty"); });
    });

    /* liquid images: the faster the pointer moves over a project image, the more it ripples, then it settles */
    var disp = $("#liquid feDisplacementMap"), turb = $("#liquid feTurbulence"), amp = 0, ampRaf = 0, lx = 0, ly = 0, seed = 0;
    var settle = function () {
      amp *= 0.9; seed += 0.003;
      disp.setAttribute("scale", amp.toFixed(1));
      turb.setAttribute("baseFrequency", (0.008 + seed % 0.004).toFixed(4) + " " + (0.012 + seed % 0.005).toFixed(4));
      if (amp > 0.3) ampRaf = requestAnimationFrame(settle); else { ampRaf = 0; disp.setAttribute("scale", "0"); }
    };
    $$(".panel-img").forEach(function (box) {
      box.addEventListener("pointermove", function (e) {
        var v = Math.hypot(e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY;
        amp = Math.min(42, amp + v * 0.5);
        if (!ampRaf) ampRaf = requestAnimationFrame(settle);
      });
    });
  }

  /* ------------------------------------------------ decision records: tabs with arrow keys */
  $$("[data-adr]").forEach(function (box) {
    var tabs = $$("[role=tab]", box), panels = $$("[role=tabpanel]", box);
    function select(i, focus, user) {
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; panels[k].hidden = !on;
        if (on && user) { panels[k].classList.remove("anim"); void panels[k].offsetWidth; panels[k].classList.add("anim"); }
      });
      if (focus) tabs[i].focus({ preventScroll: true });
      if (user) { var bar = tabs[i].parentNode; bar.scrollTo({ left: tabs[i].offsetLeft - 16, behavior: reduce ? "auto" : "smooth" }); }
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i, false, true); });
      t.addEventListener("keydown", function (e) {
        var k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (k) { e.preventDefault(); select((i + k + tabs.length) % tabs.length, true, true); }
        if (e.key === "Home") { e.preventDefault(); select(0, true, true); }
        if (e.key === "End") { e.preventDefault(); select(tabs.length - 1, true, true); }
      });
    });
    select(0);
  });

  /* ------------------------------------------------ expertise: tools, projects and the lines between them */
  var PROJ = {
    saarc: ["netKampuss and migration", "work/netkampuss/", "2025 to now"],
    alpha: ["Alphanow", "work/alphanow/", "2023 to 2025"],
    cloud: ["Cloudmatiq", "work/cloudmatiq/", "2020 to 2022"],
    optimal: ["Optimal10 tooling", "#earlier", "2023 to 2025"],
    esko: ["Esko microservices", "#earlier", "2022 to 2023"],
    qehnelo: ["Qehnelo", "#earlier", "2020"],
    atbooks: ["atBooks", "#earlier", "2019 to 2020"],
    lab: ["Lab projects", "#lab", "2026"]
  };
  var tools = $("[data-tools]"), selectTool = function () {};
  if (tools) {
    var chips = $$("button.chip", tools), roT = $("#roTitle"), roB = $("#roBody"), roL = $("#roList");
    var initial = { t: roT.textContent, b: roB.textContent };
    selectTool = function (c, fromMap) {
      var was = c && c.getAttribute("aria-pressed") === "true";
      chips.forEach(function (o) { o.setAttribute("aria-pressed", "false"); o.classList.remove("rel"); });
      roL.innerHTML = "";
      if (!c || was) { tools.classList.remove("filtering"); roT.textContent = initial.t; roB.textContent = initial.b; constellation.select(null); return; }
      c.setAttribute("aria-pressed", "true"); tools.classList.add("filtering");
      var ps = (c.getAttribute("data-p") || "").split(/\s+/).filter(Boolean);
      roT.textContent = c.textContent;
      roB.textContent = ps.length === 1 ? "Shipped in one project on this site:" : "Shipped in " + ps.length + " projects on this site:";
      ps.forEach(function (p) {
        var d = PROJ[p]; if (!d) return;
        var li = doc.createElement("li"), a = doc.createElement("a"), s = doc.createElement("span");
        a.href = d[1]; a.textContent = d[0]; s.textContent = d[2]; li.appendChild(a); li.appendChild(s); roL.appendChild(li);
      });
      chips.forEach(function (o) { if (o !== c && ps.length === 1 && (o.getAttribute("data-p") || "").split(/\s+/).indexOf(ps[0]) > -1) o.classList.add("rel"); });
      constellation.select(c);
      if (fromMap && innerWidth < 1000) $("#readout").scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
    };
    chips.forEach(function (c) { c.setAttribute("aria-pressed", "false"); c.addEventListener("click", function () { selectTool(c); }); });
  }

  /* the constellation: projects as fixed stars, tools orbiting them, a line for every project a tool shipped in */
  var constellation = (function () {
    var box = $("[data-constellation]"), api = { select: function () {} };
    if (!box || !tools) return api;
    var cv = $("canvas", box), ctx = cv.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1);
    var chips = $$("button.chip", tools), keys = Object.keys(PROJ), W = 0, H = 0, hover = -1, sel = null, mouse = null, raf = 0, t = 0;
    var projPos = {}, nodes = [];
    var rnd = (function (a) { return function () { a = (a * 9301 + 49297) % 233280; return a / 233280; }; })(83);
    function layout() {
      var r = box.getBoundingClientRect(); W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      keys.forEach(function (k, i) {
        var a = (i / keys.length) * Math.PI * 2 - Math.PI / 2;
        projPos[k] = [W / 2 + Math.cos(a) * W * 0.34, H / 2 + Math.sin(a) * H * 0.36];
      });
      nodes = chips.map(function (c, i) {
        var ps = (c.getAttribute("data-p") || "").split(/\s+/).filter(function (p) { return projPos[p]; });
        var x = 0, y = 0; ps.forEach(function (p) { x += projPos[p][0]; y += projPos[p][1]; });
        x = ps.length ? x / ps.length : W / 2; y = ps.length ? y / ps.length : H / 2;
        var ang = rnd() * Math.PI * 2, rad = 22 + rnd() * (ps.length > 1 ? 30 : 58);
        return { c: c, ps: ps, x: x + Math.cos(ang) * rad, y: y + Math.sin(ang) * rad, ph: rnd() * 6.28 };
      });
    }
    function draw() {
      raf = 0; t += 0.016;
      ctx.clearRect(0, 0, W, H);
      var active = sel ? chips.indexOf(sel) : hover;
      var activePs = active > -1 ? nodes[active].ps : null;
      nodes.forEach(function (n, i) {
        var dx = Math.sin(t * 0.6 + n.ph) * 3, dy = Math.cos(t * 0.5 + n.ph) * 3;
        if (mouse && !reduce) { var mdx = mouse[0] - n.x, mdy = mouse[1] - n.y, d = Math.hypot(mdx, mdy); if (d < 90) { dx += mdx * 0.12; dy += mdy * 0.12; } }
        n.dx = clamp(n.x + dx, 10, W - 10); n.dy = clamp(n.y + dy, 12, H - 10);
        var on = i === active;
        n.ps.forEach(function (p) {
          ctx.beginPath(); ctx.moveTo(n.dx, n.dy); ctx.lineTo(projPos[p][0], projPos[p][1]);
          ctx.strokeStyle = on ? "rgba(245,165,36,.95)" : active > -1 ? "rgba(13,27,51,.05)" : "rgba(13,27,51,.1)";
          ctx.lineWidth = on ? 1.6 : 1; ctx.stroke();
        });
      });
      nodes.forEach(function (n, i) {
        var on = i === active, related = activePs && !on && n.ps.some(function (p) { return activePs.indexOf(p) > -1; });
        ctx.beginPath(); ctx.arc(n.dx, n.dy, on ? 6 : 3.2, 0, Math.PI * 2);
        ctx.fillStyle = on ? "#F5A524" : related ? "#0D1B33" : active > -1 ? "rgba(13,27,51,.25)" : "rgba(13,27,51,.6)"; ctx.fill();
        if (on) { ctx.font = "600 14px Plex, sans-serif"; ctx.lineJoin = "round"; ctx.lineWidth = 5; ctx.strokeStyle = "#F8F9F6"; ctx.strokeText(n.c.textContent, n.dx + 10, n.dy - 8); ctx.fillStyle = "#0D1B33"; ctx.fillText(n.c.textContent, n.dx + 10, n.dy - 8); }
      });
      keys.forEach(function (k) {
        var p = projPos[k], lit = activePs && activePs.indexOf(k) > -1;
        ctx.beginPath(); ctx.arc(p[0], p[1], lit ? 9 : 7, 0, Math.PI * 2);
        ctx.fillStyle = lit ? "#F5A524" : "#0D1B33"; ctx.fill();
        ctx.font = (lit ? "600 " : "500 ") + "13px Plex, sans-serif";
        var tx = PROJ[k][0], w = ctx.measureText(tx).width, lx = clamp(p[0] - w / 2, 6, W - w - 6), ly = p[1] + (p[1] < H / 2 ? -16 : 24);
        // paper-coloured halo so lines and dots never run through a label
        ctx.lineJoin = "round"; ctx.lineWidth = 5; ctx.strokeStyle = "#F8F9F6"; ctx.strokeText(tx, lx, ly);
        ctx.fillStyle = lit ? "#0D1B33" : "#56617A"; ctx.fillText(tx, lx, ly);
      });
      if (!reduce && (mouse || inView)) raf = requestAnimationFrame(draw);
    }
    function hit(x, y) { var best = -1, bd = 18; nodes.forEach(function (n, i) { var d = Math.hypot(n.dx - x, n.dy - y); if (d < bd) { bd = d; best = i; } }); return best; }
    var inView = false;
    box.addEventListener("pointermove", function (e) { var r = box.getBoundingClientRect(); mouse = [e.clientX - r.left, e.clientY - r.top]; hover = hit(mouse[0], mouse[1]); box.style.cursor = hover > -1 ? "pointer" : ""; if (!raf) raf = requestAnimationFrame(draw); });
    box.addEventListener("pointerleave", function () { mouse = null; hover = -1; if (!raf) raf = requestAnimationFrame(draw); });
    box.addEventListener("click", function (e) { var r = box.getBoundingClientRect(), i = hit(e.clientX - r.left, e.clientY - r.top); if (i > -1) selectTool(nodes[i].c, true); });
    new IntersectionObserver(function (es) { inView = es[0].isIntersecting; if (inView && !raf) raf = requestAnimationFrame(draw); }).observe(box);
    new ResizeObserver(function () { layout(); draw(); }).observe(box);
    api.select = function (c) { sel = c; if (!raf) raf = requestAnimationFrame(draw); };
    return api;
  })();

  /* ------------------------------------------------ command menu (Ctrl K / Cmd K / "/") */
  var cmdk = $("#cmdk"), input = $("#cmdkInput"), list = $("#cmdkList");
  var home = base ? base : "";
  var ITEMS = [
    ["Intro", "Section", home + "#top"], ["Selected work", "Section", home + "#work"],
    ["netKampuss and the 30+ college migration", "Case study", base + "work/netkampuss/"],
    ["Alphanow, the banking assistant", "Case study", base + "work/alphanow/"],
    ["Cloudmatiq, one control plane for three clouds", "Case study", base + "work/cloudmatiq/"],
    ["Earlier work", "Section", home + "#earlier"], ["About", "Section", home + "#about"],
    ["Architecture decisions", "Section", home + "#decisions"], ["Expertise", "Section", home + "#expertise"],
    ["Lab: MCP and RAG evals", "Section", home + "#lab"], ["Experience", "Section", home + "#experience"],
    ["Contact", "Section", "#contact"],
    ["Copy email address", "Action", function () { copy("hello@santhoshb.com"); }],
    ["Write an email", "Action", "mailto:hello@santhoshb.com"],
    ["Open CV (PDF)", "Action", base + "assets/Santhosh_B_Technical_Lead_Resume.pdf"],
    ["LinkedIn", "Link", "https://www.linkedin.com/in/santhosh-b-3b7562365"],
    ["GitHub", "Link", "https://github.com/santhoshprakashb-hub"]
  ];
  var sel = 0, shown = [], lastFocus = null;
  function render() {
    var q = input.value.trim().toLowerCase();
    shown = ITEMS.filter(function (it) { return !q || (it[0] + " " + it[1]).toLowerCase().indexOf(q) > -1 || (q === "migration" && /netkampuss/.test(String(it[2]))) || (q === "email" && /mail/i.test(it[0])); });
    sel = Math.min(sel, Math.max(0, shown.length - 1));
    list.innerHTML = "";
    if (!shown.length) { var e = doc.createElement("li"); e.className = "empty"; e.textContent = "Nothing matches. Try work or email."; list.appendChild(e); input.removeAttribute("aria-activedescendant"); return; }
    shown.forEach(function (it, i) {
      var li = doc.createElement("li"), b = doc.createElement("button"), s = doc.createElement("span");
      li.id = "ck" + i; li.setAttribute("role", "option"); li.setAttribute("aria-selected", String(i === sel));
      if (i === sel) li.className = "sel";
      b.type = "button"; b.tabIndex = -1; b.textContent = it[0]; s.textContent = it[1]; b.appendChild(s);
      b.addEventListener("click", function () { run(it); });
      b.addEventListener("mousemove", function () { if (sel !== i) { sel = i; render(); } });
      li.appendChild(b); list.appendChild(li);
    });
    input.setAttribute("aria-activedescendant", "ck" + sel);
  }
  function run(it) {
    closeK();
    var to = it[2];
    if (typeof to === "function") return to();
    if (to.charAt(0) === "#") { var t = $(to); if (t) { t.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); history.replaceState(null, "", to); } return; }
    if (/^https?:|\.pdf$/.test(to)) window.open(to, "_blank", "noopener"); else location.href = to;
  }
  function openK() { lastFocus = doc.activeElement; cmdk.hidden = false; input.value = ""; sel = 0; render(); input.focus(); body.style.overflow = "hidden"; }
  function closeK() { cmdk.hidden = true; body.style.overflow = ""; if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }
  if (cmdk) {
    $$("[data-cmdk]").forEach(function (b) { b.addEventListener("click", openK); });
    input.addEventListener("input", function () { sel = 0; render(); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); sel = (sel + 1) % Math.max(1, shown.length); render(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); sel = (sel - 1 + shown.length) % Math.max(1, shown.length); render(); }
      else if (e.key === "Enter") { e.preventDefault(); if (shown[sel]) run(shown[sel]); }
      else if (e.key === "Escape") { e.preventDefault(); closeK(); }
      else if (e.key === "Tab") e.preventDefault();
    });
    cmdk.addEventListener("click", function (e) { if (e.target === cmdk) closeK(); });
    doc.addEventListener("keydown", function (e) {
      var typing = /INPUT|TEXTAREA|SELECT/.test((doc.activeElement || {}).tagName || "");
      if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); cmdk.hidden ? openK() : closeK(); }
      else if (e.key === "/" && !typing && cmdk.hidden) { e.preventDefault(); openK(); }
    });
    if (/Mac|iPhone|iPad/.test(navigator.platform || "")) $$("[data-cmdk] kbd").forEach(function (k) { k.textContent = "⌘K"; });
  }

  var yr = $("#yr"); if (yr) yr.textContent = String(new Date().getFullYear());
  onScroll();
})();
