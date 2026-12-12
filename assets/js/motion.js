/* motion.js — boot sequence, live service mesh, telemetry HUD, text decode,
   pointer effects, command palette and response toasts.
   The command palette and toasts work for everyone; the animated parts are
   skipped when the visitor asks for reduced motion. */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var finePointer = !!(window.matchMedia && window.matchMedia("(pointer:fine)").matches);
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  function cssVar(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }

  /* ================================================== toast */
  var toastEl = null, toastTimer = null;
  function toast(html) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = html;
    void toastEl.offsetWidth;
    toastEl.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("on"); }, 2300);
  }

  var copyBtn = $("#copyEmail");
  if (copyBtn) copyBtn.addEventListener("click", function () {
    setTimeout(function () { toast("HTTP/1.1 <b>200 OK</b> · email copied to clipboard"); }, 60);
  });
  $$('a[href$=".pdf"]').forEach(function (a) {
    a.addEventListener("click", function () { toast("HTTP/1.1 <b>200 OK</b> · CV opened in a new tab"); });
  });

  /* ================================================== colour theme picker */
  var PALS = [
    { id: "modern", name: "Modern Tech", sw: ["#0B1220", "#2563EB", "#22D3EE"] },
    { id: "purple", name: "Creative Purple", sw: ["#2E1065", "#7C3AED", "#F0ABFC"] },
    { id: "luxury", name: "Luxury Gold", sw: ["#111111", "#C8A96A", "#F5F0E8"] },
    { id: "fintech", name: "Fintech Green", sw: ["#0B132B", "#1C7C54", "#D9EAD3"] },
    { id: "glass", name: "Liquid Glass", sw: ["#EEF0F6", "#6D4AFF", "#2DD4BF"] }
  ];
  function curPal() { return root.getAttribute("data-palette") || "modern"; }
  function curMode() { return root.getAttribute("data-theme") || "system"; }
  function paintModeBtns() {
    var dark = root.getAttribute("data-theme") === "dark" || (!root.getAttribute("data-theme") && !(window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches));
    ["themeToggleRail", "themeToggleTop"].forEach(function (id) {
      var b = document.getElementById(id); if (!b) return;
      var long = id === "themeToggleRail";
      b.textContent = dark ? (long ? "Light mode" : "Light") : (long ? "Dark mode" : "Dark");
    });
  }
  function themeChanged() { try { window.dispatchEvent(new CustomEvent("sb-theme-change")); } catch (e) {} }
  function setPalette(id, silent) {
    root.setAttribute("data-palette", id);
    try { localStorage.setItem("sb-palette", id); } catch (e) {}
    paintPop(); themeChanged();
    if (!silent) { var p = PALS.filter(function (x) { return x.id === id; })[0]; toast("theme · <b>" + (p ? p.name : id) + "</b> applied"); }
  }
  function setMode(m) {
    if (m === "system") { root.removeAttribute("data-theme"); try { localStorage.setItem("sb-theme", "system"); } catch (e) {} }
    else { root.setAttribute("data-theme", m); try { localStorage.setItem("sb-theme", m); } catch (e) {} }
    paintModeBtns(); paintPop(); themeChanged();
  }
  var pop = null, popFor = null;
  function buildPop() {
    pop = document.createElement("div");
    pop.className = "pal-pop"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Colour theme");
    var h = '<h4>Colour theme</h4><div role="radiogroup" aria-label="Colour theme">';
    PALS.forEach(function (p) {
      h += '<button type="button" class="pal-opt" role="radio" data-pal="' + p.id + '"><span class="pal-sw"><i style="background:' + p.sw[0] + '"></i><i style="background:' + p.sw[1] + '"></i><i style="background:' + p.sw[2] + '"></i></span>' + p.name + '<span class="pal-tick">✓</span></button>';
    });
    h += '</div><h4 style="margin-top:12px">Mode</h4><div class="pal-modes" role="radiogroup" aria-label="Light or dark">' +
      '<button type="button" class="pal-mode" role="radio" data-mode="system">Auto</button><button type="button" class="pal-mode" role="radio" data-mode="dark">Dark</button><button type="button" class="pal-mode" role="radio" data-mode="light">Light</button></div>';
    pop.innerHTML = h;
    document.body.appendChild(pop);
    pop.addEventListener("click", function (e) {
      var o = e.target.closest(".pal-opt"); if (o) { setPalette(o.getAttribute("data-pal")); return; }
      var m = e.target.closest(".pal-mode"); if (m) setMode(m.getAttribute("data-mode"));
    });
    document.addEventListener("mousedown", function (e) { if (pop.classList.contains("on") && !pop.contains(e.target) && !e.target.closest(".pal-btn")) closePop(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && pop.classList.contains("on")) { closePop(); if (popFor) popFor.focus(); } });
  }
  function paintPop() {
    if (!pop) return;
    $$(".pal-opt", pop).forEach(function (o) { o.setAttribute("aria-checked", String(o.getAttribute("data-pal") === curPal())); });
    $$(".pal-mode", pop).forEach(function (o) { o.setAttribute("aria-checked", String(o.getAttribute("data-mode") === curMode())); });
  }
  function openPop(btn) {
    if (!pop) buildPop();
    popFor = btn; paintPop();
    var r = btn.getBoundingClientRect(), w = 250, h = pop.offsetHeight || 330;
    var left = Math.min(window.innerWidth - w - 12, Math.max(12, r.left));
    var top = r.top - h - 8 > 12 ? r.top - h - 8 : r.bottom + 8;
    pop.style.left = left + "px"; pop.style.top = top + "px";
    pop.classList.add("on"); btn.setAttribute("aria-expanded", "true");
    var sel = $(".pal-opt[aria-checked='true']", pop); if (sel) sel.focus();
  }
  function closePop() { if (!pop) return; pop.classList.remove("on"); $$(".pal-btn").forEach(function (b) { b.setAttribute("aria-expanded", "false"); }); }
  $$(".pal-btn").forEach(function (b) {
    b.hidden = false;
    b.addEventListener("click", function () { if (pop && pop.classList.contains("on")) closePop(); else openPop(b); });
  });
  ["themeToggleRail", "themeToggleTop"].forEach(function (id) { var b = document.getElementById(id); if (b) b.addEventListener("click", function () { setTimeout(function () { paintPop(); themeChanged(); }, 0); }); });

  /* ================================================== command palette */
  var EMAIL = "santhoshprakashb@gmail.com";
  function copyEmail() {
    function ok() { toast("HTTP/1.1 <b>200 OK</b> · email copied to clipboard"); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(EMAIL).then(ok, function () { location.href = "mailto:" + EMAIL; });
    else location.href = "mailto:" + EMAIL;
  }
  function goTo(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", "#" + id);
  }
  var commands = [];
  $$("#railnav a").forEach(function (a) {
    var spans = a.querySelectorAll("span");
    var num = spans[0] ? spans[0].textContent.trim() : "";
    var label = spans[1] ? spans[1].textContent.trim() : a.textContent.trim();
    var id = a.getAttribute("href").slice(1);
    commands.push({ group: "Go to", n: num, label: label, hint: "#" + id, keys: label + " " + id, run: function () { goTo(id); } });
  });
  $$("#projects .proj h3").forEach(function (h) {
    var card = h.closest(".proj");
    if (!card.id) card.id = "p-" + h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
    commands.push({ group: "Projects", n: "◆", label: h.textContent.trim(), hint: "project", keys: h.textContent + " project work", run: function () { goTo(card.id); } });
  });
  commands.push(
    { group: "Actions", n: "@", label: "Copy email address", hint: EMAIL, keys: "email contact copy mail", run: copyEmail },
    { group: "Actions", n: "↓", label: "View CV (PDF)", hint: "new tab", keys: "cv resume download pdf view", run: function () { window.open($('a[href$=".pdf"]') ? $('a[href$=".pdf"]').href : "assets/Santhosh_B_Technical_Lead_Resume.pdf", "_blank", "noopener"); toast("HTTP/1.1 <b>200 OK</b> · CV opened in a new tab"); } },
    { group: "Actions", n: "◐", label: "Toggle light / dark theme", hint: "theme", keys: "theme dark light mode toggle", run: function () { var b = $("#themeToggleRail") || $("#themeToggleTop"); if (b) b.click(); } },
    { group: "Elsewhere", n: "in", label: "Open LinkedIn", hint: "linkedin.com", keys: "linkedin social profile", run: function () { window.open("https://www.linkedin.com/in/santhosh-b-3b7562365", "_blank", "noopener"); } },
    { group: "Elsewhere", n: "gh", label: "Open GitHub", hint: "github.com", keys: "github code repos", run: function () { window.open("https://github.com/santhoshprakashb-hub", "_blank", "noopener"); } }
  );

  PALS.forEach(function (p) {
    commands.push({ group: "Theme", n: "●", label: "Theme: " + p.name, hint: "colour", keys: "theme colour color palette " + p.name + " " + p.id, run: function () { setPalette(p.id); } });
  });
  var cmdWrap = null, cmdInput, cmdList, cmdShown = [], cmdSel = 0, lastFocus = null;
  function buildPalette() {
    cmdWrap = document.createElement("div");
    cmdWrap.className = "cmd-backdrop";
    cmdWrap.innerHTML =
      '<div class="cmd" role="dialog" aria-modal="true" aria-label="Command menu">' +
      '<div class="cmd-in"><span aria-hidden="true">&gt;_</span><input type="text" placeholder="Jump to a section, project or action…" aria-label="Search commands" aria-controls="cmdList" aria-autocomplete="list" autocomplete="off" spellcheck="false"></div>' +
      '<ul class="cmd-list" id="cmdList" role="listbox"></ul>' +
      '<div class="cmd-foot"><span>↑↓ move</span><span>↵ run</span><span>esc close</span></div></div>';
    document.body.appendChild(cmdWrap);
    cmdInput = $("input", cmdWrap);
    cmdList = $(".cmd-list", cmdWrap);
    cmdWrap.addEventListener("mousedown", function (e) { if (e.target === cmdWrap) closePalette(); });
    cmdInput.addEventListener("input", function () { cmdSel = 0; renderPalette(); });
    cmdInput.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); cmdSel = Math.min(cmdShown.length - 1, cmdSel + 1); paintSel(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); cmdSel = Math.max(0, cmdSel - 1); paintSel(); }
      else if (e.key === "Enter") { e.preventDefault(); runSel(); }
      else if (e.key === "Escape") { e.preventDefault(); closePalette(); }
      else if (e.key === "Tab") { e.preventDefault(); }
    });
    cmdList.addEventListener("click", function (e) {
      var li = e.target.closest(".cmd-item");
      if (!li) return;
      cmdSel = +li.getAttribute("data-i");
      runSel();
    });
    cmdList.addEventListener("mousemove", function (e) {
      var li = e.target.closest(".cmd-item");
      if (li && +li.getAttribute("data-i") !== cmdSel) { cmdSel = +li.getAttribute("data-i"); paintSel(); }
    });
  }
  function score(c, q) {
    if (!q) return 1;
    var hay = (c.label + " " + c.keys + " " + c.group).toLowerCase(), i = 0, s = 0, last = -1;
    if (hay.indexOf(q) !== -1) return 100 - hay.indexOf(q);
    for (var k = 0; k < q.length; k++) {
      i = hay.indexOf(q[k], last + 1);
      if (i === -1) return 0;
      s += i === last + 1 ? 3 : 1;
      last = i;
    }
    return s;
  }
  function esc(t) { return t.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function renderPalette() {
    var q = cmdInput.value.trim().toLowerCase();
    cmdShown = commands.map(function (c) { return { c: c, s: score(c, q) }; })
      .filter(function (x) { return x.s > 0; });
    if (q) cmdShown.sort(function (a, b) { return b.s - a.s; });
    cmdShown = cmdShown.map(function (x) { return x.c; });
    var html = "", group = null;
    cmdShown.forEach(function (c, i) {
      if (!q && c.group !== group) { group = c.group; html += '<li class="cmd-group" role="presentation">' + esc(group) + "</li>"; }
      html += '<li class="cmd-item" role="option" id="cmd-o' + i + '" data-i="' + i + '"><span class="ci-n">' + esc(c.n) + "</span><span>" + esc(c.label) + '</span><span class="ci-hint">' + esc(c.hint) + "</span></li>";
    });
    cmdList.innerHTML = html || '<li class="cmd-empty">404 · nothing matches “' + esc(cmdInput.value) + "”</li>";
    paintSel();
  }
  function paintSel() {
    $$(".cmd-item", cmdList).forEach(function (li) {
      var on = +li.getAttribute("data-i") === cmdSel;
      li.setAttribute("aria-selected", String(on));
      if (on) { cmdInput.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); }
    });
  }
  function runSel() { var c = cmdShown[cmdSel]; if (!c) return; closePalette(); setTimeout(c.run, 30); }
  function openPalette() {
    if (!cmdWrap) buildPalette();
    if (cmdWrap.classList.contains("on")) return;
    lastFocus = document.activeElement;
    cmdWrap.style.display = "flex";
    cmdInput.value = ""; cmdSel = 0; renderPalette();
    void cmdWrap.offsetWidth;
    cmdWrap.classList.add("on");
    cmdInput.focus();
  }
  function closePalette() {
    if (!cmdWrap || !cmdWrap.classList.contains("on")) return;
    cmdWrap.classList.remove("on");
    setTimeout(function () { if (!cmdWrap.classList.contains("on")) cmdWrap.style.display = "none"; }, 180);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    var typing = /INPUT|TEXTAREA|SELECT/.test(tag) || (e.target && e.target.isContentEditable);
    if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) { e.preventDefault(); if (cmdWrap && cmdWrap.classList.contains("on")) closePalette(); else openPalette(); }
    else if (e.key === "/" && !typing) { e.preventDefault(); openPalette(); }
  });
  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || "");
  $$(".cmd-open").forEach(function (b) {
    b.hidden = false;
    var k = $("kbd", b);
    if (k) k.textContent = isMac ? "⌘K" : "Ctrl K";
    b.addEventListener("click", openPalette);
  });

  /* ================================================== everything below is motion */
  if (reduce) { root.classList.remove("boot"); return; }

  /* ---------------------------------------- headline words */
  var h1 = $(".hero h1");
  var wordIndex = 0;
  if (h1) {
    h1.setAttribute("aria-label", h1.textContent.replace(/\s+/g, " ").trim());
    (function split(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
        if (ch.nodeType === 3) {
          var frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement("span"); w.className = "w"; w.setAttribute("aria-hidden", "true");
            var wi = document.createElement("span"); wi.className = "wi"; wi.style.setProperty("--d", String(wordIndex++));
            wi.textContent = part; w.appendChild(wi); frag.appendChild(w);
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1 && ch.tagName !== "BR") split(ch);
      });
    })(h1);
  }

  /* ---------------------------------------- text decode */
  var GLYPHS = "ABCDEF0123456789#$%&/<>_=+*";
  function decode(el, dur) {
    if (el.__decoded) return; el.__decoded = true;
    var nodes = [];
    (function walk(n) { n.childNodes.forEach(function (c) { if (c.nodeType === 3 && c.textContent.trim()) nodes.push({ n: c, t: c.textContent }); else if (c.nodeType === 1) walk(c); }); })(el);
    var total = nodes.reduce(function (s, x) { return s + x.t.length; }, 0);
    if (!total) return;
    el.classList.add("decoding");
    var t0 = null; dur = dur || 620;
    function frame(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur), revealed = Math.floor(k * total), seen = 0;
      nodes.forEach(function (x) {
        var out = "";
        for (var i = 0; i < x.t.length; i++, seen++) {
          var ch = x.t[i];
          out += (seen < revealed || /[\s·—,.\-]/.test(ch)) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
        x.n.textContent = out;
      });
      if (k < 1) requestAnimationFrame(frame);
      else { nodes.forEach(function (x) { x.n.textContent = x.t; }); el.classList.remove("decoding"); }
    }
    requestAnimationFrame(frame);
  }
  var decodeTargets = $$(".sec-eyebrow, .adr-n, .row-k, .spec-k");
  if ("IntersectionObserver" in window) {
    var dio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { decode(en.target, en.target.classList.contains("sec-eyebrow") ? 700 : 480); dio.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -12% 0px" });
    decodeTargets.forEach(function (el) { dio.observe(el); });
  }

  /* ---------------------------------------- boot sequence */
  function runBoot(done) {
    var lines = [
      ['<span class="prompt">$</span> <span class="bcmd">ssh santhosh@production</span>', ""],
      ["  resolving tenant context", "ok"],
      ["  warming redis read cache", "ok"],
      ["  loading 7 projects · 4 decisions", "ok"],
      ["  reconciling 30+ colleges", "0 unaccounted"],
      ['<span class="final">HTTP/1.1 <b>200 OK</b> · welcome</span>', ""]
    ];
    var scr = document.createElement("div");
    scr.className = "boot-screen";
    scr.setAttribute("aria-hidden", "true");
    var html = '<div class="boot-term">';
    lines.forEach(function (l) { html += '<div class="ln"><span>' + l[0] + "</span>" + (l[1] ? '<span class="ok">' + l[1] + "</span>" : "") + "</div>"; });
    html += '<div class="boot-bar"><i></i></div></div><button class="boot-skip" type="button" tabindex="-1">skip ↵</button>';
    scr.innerHTML = html;
    document.body.appendChild(scr);
    var lns = $$(".ln", scr), finished = false, timers = [];
    function finish() {
      if (finished) return; finished = true;
      timers.forEach(clearTimeout);
      lns.forEach(function (l) { l.classList.add("on"); });
      root.classList.remove("boot");
      scr.classList.add("out");
      document.removeEventListener("keydown", finish);
      setTimeout(function () { scr.remove(); }, 700);
      done();
    }
    requestAnimationFrame(function () { $(".boot-bar i", scr).style.transform = "scaleX(1)"; });
    lns.forEach(function (l, i) { timers.push(setTimeout(function () { l.classList.add("on"); }, 90 + i * 150)); });
    timers.push(setTimeout(finish, 90 + lns.length * 150 + 260));
    scr.addEventListener("click", finish);
    document.addEventListener("keydown", finish);
  }

  function afterBoot() {
    startMesh();
    $$(".hero-kicker").forEach(function (k) { decode(k, 760); });
  }
  if (root.classList.contains("boot")) {
    root.style.setProperty("--boot-delay", "1250ms");
    try { sessionStorage.setItem("sb-booted", "1"); } catch (e) {}
    runBoot(afterBoot);
  } else {
    afterBoot();
  }

  /* ---------------------------------------- holographic globe + grid floor (hero) */
  function startMesh() {
    var hero = $(".hero");
    if (!hero || !window.HTMLCanvasElement) return;
    var cv = document.createElement("canvas");
    cv.className = "mesh"; cv.setAttribute("aria-hidden", "true");
    hero.insertBefore(cv, hero.firstChild);
    var ctx = cv.getContext("2d");
    var W = 0, H = 0, dpr = 1, running = false, visible = true, raf = 0;
    var col = {};
    function rgb(c) {
      c = (c || "").trim();
      if (c.charAt(0) === "#") {
        if (c.length === 4) c = "#" + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
        return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
      }
      var m = c.match(/[\d.]+/g); return m ? [+m[0], +m[1], +m[2]] : [128, 128, 128];
    }
    function readColors() {
      col.a = rgb(cssVar("--accent")); col.b = rgb(cssVar("--accent-2") || cssVar("--accent"));
      col.n = rgb(cssVar("--fg-faint")); col.l = rgb(cssVar("--fg-muted"));
    }
    function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a.toFixed(3) + ")"; }
    readColors();
    new MutationObserver(readColors).observe(root, { attributes: true, attributeFilter: ["data-theme", "data-palette"] });
    if (window.matchMedia) { var mm = window.matchMedia("(prefers-color-scheme: light)"); if (mm.addEventListener) mm.addEventListener("change", readColors); }

    var N = window.innerWidth < 700 ? 140 : 260, pts = [];
    for (var i = 0; i < N; i++) {                       /* fibonacci sphere */
      var y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
      pts.push([Math.cos(th) * r, y, Math.sin(th) * r]);
    }
    var arcs = [], rotY = 0, rotX = -0.32, vY = 0.0022, tX = -0.32, tV = 0.0022, gridT = 0, lastArc = 0;
    var cx, cy, R, mouse = null;
    function size() {
      var rc = cv.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = rc.width; H = rc.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var narrow = W < 760;
      cx = narrow ? W * 0.8 : W * 0.8; cy = narrow ? H * 0.16 : H * 0.34;
      R = narrow ? Math.min(W, H) * 0.3 : Math.min(W * 0.2, H * 0.36);
    }
    function proj(p) {
      var x = p[0], y = p[1], z = p[2];
      var cy1 = Math.cos(rotY), sy1 = Math.sin(rotY);
      var x1 = x * cy1 + z * sy1, z1 = -x * sy1 + z * cy1;
      var cx1 = Math.cos(rotX), sx1 = Math.sin(rotX);
      var y2 = y * cx1 - z1 * sx1, z2 = y * sx1 + z1 * cx1;
      var f = 2.6 / (2.6 + z2);
      return [cx + x1 * R * f, cy + y2 * R * f, z2, f];
    }
    function slerp(a, b, t, lift) {
      var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], om = Math.acos(Math.max(-1, Math.min(1, d))), so = Math.sin(om) || 1;
      var k1 = Math.sin((1 - t) * om) / so, k2 = Math.sin(t * om) / so, h = 1 + lift * Math.sin(Math.PI * t);
      return [(a[0] * k1 + b[0] * k2) * h, (a[1] * k1 + b[1] * k2) * h, (a[2] * k1 + b[2] * k2) * h];
    }
    function newArc(from) {
      var a = from != null ? from : (Math.random() * N) | 0, b = (Math.random() * N) | 0;
      if (a === b) return;
      arcs.push({ a: pts[a], b: pts[b], t: 0, sp: 0.006 + Math.random() * 0.008, lift: 0.18 + Math.random() * 0.25, life: 1 });
    }
    function ring(lat, alpha, colr) {
      ctx.beginPath();
      for (var k = 0; k <= 72; k++) {
        var t = k / 72 * Math.PI * 2, r = Math.cos(lat);
        var q = proj([Math.cos(t) * r, Math.sin(lat), Math.sin(t) * r]);
        if (k === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
      }
      ctx.strokeStyle = rgba(colr, alpha); ctx.stroke();
    }
    function grid() {
      var horizon = H * 0.66, rows = 14, colsN = 22, vp = W * 0.62;
      gridT = (gridT + 0.006) % 1;
      ctx.lineWidth = 1;
      for (var r2 = 0; r2 < rows; r2++) {
        var z = (r2 + gridT) / rows, yy = horizon + Math.pow(z, 2.2) * (H - horizon);
        ctx.strokeStyle = rgba(col.a, 0.05 + z * 0.22);
        ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke();
      }
      for (var c2 = -colsN; c2 <= colsN; c2++) {
        var xb = vp + c2 * (W / colsN) * 1.6;
        ctx.strokeStyle = rgba(col.b, 0.12);
        ctx.beginPath(); ctx.moveTo(vp + c2 * 6, horizon); ctx.lineTo(xb, H); ctx.stroke();
      }
      var g = ctx.createLinearGradient(0, horizon - 2, 0, horizon + 30);
      g.addColorStop(0, rgba(col.a, 0.3)); g.addColorStop(1, rgba(col.a, 0));
      ctx.fillStyle = g; ctx.fillRect(0, horizon - 1, W, 30);
      /* fade the floor in from the right and out at the far edges */
      ctx.globalCompositeOperation = "destination-in";
      var m = ctx.createLinearGradient(0, 0, W, 0);
      m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(0.45, "rgba(0,0,0,0)"); m.addColorStop(0.75, "rgba(0,0,0,1)"); m.addColorStop(1, "rgba(0,0,0,.2)");
      ctx.fillStyle = m; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
    }
    function tick(ts) {
      raf = 0; if (!running) return;
      ctx.clearRect(0, 0, W, H);
      vY += (tV - vY) * 0.04; rotY += vY; rotX += (tX - rotX) * 0.05;
      grid();
      /* halo */
      var hg = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.35);
      hg.addColorStop(0, rgba(col.a, 0.10)); hg.addColorStop(0.6, rgba(col.b, 0.05)); hg.addColorStop(1, rgba(col.a, 0));
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(cx, cy, R * 1.35, 0, 6.283); ctx.fill();
      /* latitude rings + equator */
      ctx.lineWidth = 1;
      [-1.0, -0.5, 0.5, 1.0].forEach(function (l) { ring(l, 0.10, col.l); });
      ring(0, 0.35, col.a);
      /* points, back to front */
      var P = pts.map(proj).sort(function (p, q) { return p[2] - q[2]; });
      for (var i = 0; i < P.length; i++) {
        var p = P[i], front = (1 - p[2]) / 2;          /* 0 back, 1 front */
        ctx.fillStyle = front > 0.55 ? rgba(col.a, 0.25 + front * 0.65) : rgba(col.n, 0.12 + front * 0.4);
        var s = 0.6 + front * 1.7 * p[3];
        ctx.fillRect(p[0] - s / 2, p[1] - s / 2, s, s);
      }
      /* arcs with travelling pulses */
      if (ts - lastArc > 420 && arcs.length < 9) { lastArc = ts; newArc(); }
      for (var k = arcs.length - 1; k >= 0; k--) {
        var A = arcs[k]; A.t += A.sp;
        if (A.t > 1.35) { arcs.splice(k, 1); continue; }
        var head = Math.min(1, A.t), tail = Math.max(0, A.t - 0.45), steps = 26;
        ctx.lineWidth = 1.4;
        var prev = null;
        for (var s2 = 0; s2 <= steps; s2++) {
          var t = tail + (head - tail) * s2 / steps, q = proj(slerp(A.a, A.b, t, A.lift));
          if (prev) {
            var al = (s2 / steps) * 0.9 * (q[2] < 0.2 ? 1 : 0.35);
            ctx.strokeStyle = rgba(s2 / steps > 0.5 ? col.a : col.b, al);
            ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
          }
          prev = q;
        }
        if (A.t <= 1 && prev) {
          ctx.fillStyle = rgba(col.a, 0.95); ctx.beginPath(); ctx.arc(prev[0], prev[1], 2.2, 0, 6.283); ctx.fill();
          ctx.fillStyle = rgba(col.a, 0.25); ctx.beginPath(); ctx.arc(prev[0], prev[1], 6, 0, 6.283); ctx.fill();
        } else if (prev) {
          var pr = (A.t - 1) / 0.35;
          ctx.strokeStyle = rgba(col.b, 0.6 * (1 - pr)); ctx.beginPath(); ctx.arc(prev[0], prev[1], 3 + pr * 14, 0, 6.283); ctx.stroke();
        }
      }
      /* orbiting satellite */
      var st = ts / 2600, sp = proj([Math.cos(st) * 1.32, Math.sin(st * 0.7) * 0.25, Math.sin(st) * 1.32]);
      ctx.fillStyle = rgba(col.b, sp[2] < 0 ? 0.95 : 0.35); ctx.beginPath(); ctx.arc(sp[0], sp[1], 2.6, 0, 6.283); ctx.fill();
      raf = requestAnimationFrame(tick);
    }
    function play() { if (!running && visible && !document.hidden) { running = true; raf = requestAnimationFrame(tick); } }
    function pause() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    size();
    requestAnimationFrame(function () { cv.classList.add("on"); });
    play();
    var rto;
    window.addEventListener("resize", function () { clearTimeout(rto); rto = setTimeout(size, 120); }, { passive: true });
    document.addEventListener("visibilitychange", function () { if (document.hidden) pause(); else play(); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) play(); else pause(); }).observe(hero);
    if (finePointer) {
      hero.addEventListener("pointermove", function (e) {
        var rc = cv.getBoundingClientRect(), mx = (e.clientX - rc.left) / W - 0.5, my = (e.clientY - rc.top) / H - 0.5;
        tV = 0.0022 + mx * 0.012; tX = -0.32 + my * 0.6;
      }, { passive: true });
      hero.addEventListener("pointerleave", function () { tV = 0.0022; tX = -0.32; });
      hero.addEventListener("click", function (e) {
        if (e.target.closest("a,button")) return;
        var src = (Math.random() * N) | 0; for (var j = 0; j < 6; j++) newArc(src);
        vY += 0.03;
      });
    }
  }

  /* ---------------------------------------- section dividers + pipeline timeline */
  if ("IntersectionObserver" in window) {
    var secIO = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("seen"); secIO.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -20% 0px" });
    $$("section:not(.hero)").forEach(function (s) { s.classList.add("fx-line"); secIO.observe(s); });
  }
  var tl = $(".tl");
  if (tl) {
    tl.classList.add("fx-pipe");
    var tlItems = $$(".tl-item", tl), tlTick = false;
    function tlDraw() {
      tlTick = false;
      var r = tl.getBoundingClientRect(), focus = innerHeight * 0.62;
      var p = Math.min(1, Math.max(0, (focus - r.top) / r.height));
      tl.style.setProperty("--tlp", p.toFixed(4));
      tlItems.forEach(function (it) { it.classList.toggle("passed", it.getBoundingClientRect().top + 30 < focus); });
    }
    window.addEventListener("scroll", function () { if (!tlTick) { tlTick = true; requestAnimationFrame(tlDraw); } }, { passive: true });
    window.addEventListener("resize", tlDraw, { passive: true });
    tlDraw();
  }

  /* ---------------------------------------- telemetry HUD */
  /* HUD switched off for now: set HUD_ON to true to bring the panel back */
  var HUD_ON = false;
  var hud = HUD_ON ? $("#hud") : null;
  if (hud) {
    hud.hidden = false;
    var traceId = (Math.random().toString(16).slice(2, 6) + "·" + Math.random().toString(16).slice(2, 6));
    hud.innerHTML =
      '<div class="hud-row"><span class="hud-k">status</span><span class="hud-live">live</span></div>' +
      '<div class="hud-row"><span class="hud-k">trace</span><span class="hud-v">' + traceId + "</span></div>" +
      '<div class="hud-row"><span class="hud-k">span</span><span class="hud-v acc" id="hudSpan">01/08</span></div>' +
      '<div class="hud-row"><span class="hud-k">p95</span><span class="hud-v" id="hudLat">— ms</span></div>' +
      '<div class="hud-row"><span class="hud-k">uptime</span><span class="hud-v" id="hudUp">00:00:00</span></div>' +
      '<div class="hud-spark" id="hudSpark">' + new Array(24).join("<i></i>") + "<i></i></div>";
    var spanEl = $("#hudSpan"), latEl = $("#hudLat"), upEl = $("#hudUp"), bars = $$("#hudSpark i");
    var hist = bars.map(function () { return 0.15 + Math.random() * 0.2; });
    var lastY = window.scrollY, vel = 0, t0 = Date.now();
    var total = $$("#railnav a").length;
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    setInterval(function () {
      var y = window.scrollY; vel = vel * 0.6 + Math.abs(y - lastY) * 0.4; lastY = y;
      var lat = Math.round(38 + Math.min(260, vel * 0.9) + Math.random() * 14);
      latEl.textContent = lat + " ms";
      hist.push(Math.min(1, lat / 300)); hist.shift();
      bars.forEach(function (b, i) { b.style.height = Math.max(2, Math.round(hist[i] * 18)) + "px"; });
      var s = Math.floor((Date.now() - t0) / 1000);
      upEl.textContent = pad(Math.floor(s / 3600)) + ":" + pad(Math.floor(s / 60) % 60) + ":" + pad(s % 60);
      var act = $("#railnav a.active .num");
      var label = $("#railnav a.active span:last-child");
      if (act) spanEl.textContent = act.textContent.trim() + "/" + pad(total) + " · " + (label ? label.textContent.trim().toLowerCase() : "");
    }, 260);
  }

  /* ---------------------------------------- pointer effects */
  if (!finePointer) return;

  $$(".proj, .pillar, .adr, .cc, .stat, .pr, .tl-what").forEach(function (el) {
    el.classList.add("fx-spot");
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty("--mx", (e.clientX - r.left) + "px");
      el.style.setProperty("--my", (e.clientY - r.top) + "px");
    }, { passive: true });
  });
  $$(".pillar, .adr, .pr, .stat, .cc").forEach(function (el) {
    el.classList.add("fx-tilt");
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      el.classList.add("tracking");
      el.style.setProperty("--ry", (px * 4).toFixed(2) + "deg");
      el.style.setProperty("--rx", (-py * 4).toFixed(2) + "deg");
    }, { passive: true });
    el.addEventListener("pointerleave", function () {
      el.classList.remove("tracking");
      el.style.setProperty("--ry", "0deg"); el.style.setProperty("--rx", "0deg");
    });
  });
  $$(".cta").forEach(function (b) {
    b.classList.add("fx-mag");
    b.addEventListener("pointermove", function (e) {
      var r = b.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      b.classList.add("tracking");
      b.style.transform = "translate(" + (dx * 0.22).toFixed(1) + "px," + (dy * 0.32).toFixed(1) + "px)";
    }, { passive: true });
    b.addEventListener("pointerleave", function () { b.classList.remove("tracking"); b.style.transform = ""; });
  });

  var glow = document.createElement("div");
  glow.className = "cursor-glow"; glow.setAttribute("aria-hidden", "true");
  document.body.appendChild(glow);
  var gx = innerWidth / 2, gy = innerHeight / 2, tx = gx, ty = gy, gRaf = 0;
  function gTick() {
    gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12;
    glow.style.transform = "translate(" + gx.toFixed(1) + "px," + gy.toFixed(1) + "px)";
    gRaf = Math.abs(tx - gx) + Math.abs(ty - gy) > 0.5 ? requestAnimationFrame(gTick) : 0;
  }
  document.addEventListener("pointermove", function (e) {
    tx = e.clientX; ty = e.clientY; glow.classList.add("on");
    if (!gRaf) gRaf = requestAnimationFrame(gTick);
  }, { passive: true });
  document.addEventListener("pointerleave", function () { glow.classList.remove("on"); });
})();
