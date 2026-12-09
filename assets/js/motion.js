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
    { id: "amber", name: "Amber signal", sw: ["#0A0E13", "#F0A848", "#985609"] },
    { id: "cyan", name: "Terminal cyan", sw: ["#061015", "#2DD4E6", "#0B7285"] },
    { id: "violet", name: "AI violet", sw: ["#0C0A14", "#A78BFA", "#6D28D9"] },
    { id: "green", name: "Ops green", sw: ["#070D0A", "#4ADE80", "#15803D"] },
    { id: "blue", name: "Electric blue", sw: ["#080C16", "#60A5FA", "#1D4ED8"] }
  ];
  function curPal() { return root.getAttribute("data-palette") || "amber"; }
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
    if (id === "amber") root.removeAttribute("data-palette"); else root.setAttribute("data-palette", id);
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

  /* ---------------------------------------- live service mesh (hero) */
  function startMesh() {
    var hero = $(".hero");
    if (!hero || !window.HTMLCanvasElement) return;
    var cv = document.createElement("canvas");
    cv.className = "mesh"; cv.setAttribute("aria-hidden", "true");
    hero.insertBefore(cv, hero.firstChild);
    var ctx = cv.getContext("2d");
    var W = 0, H = 0, dpr = 1, nodes = [], packets = [], bursts = [], running = false, visible = true, raf = 0;
    var mouse = { x: -9999, y: -9999, on: false };
    var col = {};
    function readColors() {
      col.accent = cssVar("--accent") || "#F0A848";
      col.line = cssVar("--line-strong") || "#2D3B4B";
      col.node = cssVar("--fg-faint") || "#7A8898";
      col.live = cssVar("--live") || "#58C08A";
    }
    readColors();
    new MutationObserver(readColors).observe(root, { attributes: true, attributeFilter: ["data-theme", "data-palette"] });
    if (window.matchMedia) { var mm = window.matchMedia("(prefers-color-scheme: light)"); if (mm.addEventListener) mm.addEventListener("change", readColors); }

    function size() {
      var r = cv.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var target = Math.round(Math.min(64, Math.max(20, (W * H) / 19000)));
      while (nodes.length < target) nodes.push(mk());
      nodes.length = target;
    }
    function mk() {
      var big = Math.random() < 0.14;
      return { x: Math.random() * (W || 800), y: Math.random() * (H || 600), vx: (Math.random() - 0.5) * 0.22, vy: (Math.random() - 0.5) * 0.22, r: big ? 2.6 : 1.4, hub: big, glow: 0 };
    }
    var LINK = 150;
    function neighbours(i) {
      var a = nodes[i], out = [];
      for (var j = 0; j < nodes.length; j++) {
        if (j === i) continue;
        var dx = nodes[j].x - a.x, dy = nodes[j].y - a.y;
        if (dx * dx + dy * dy < LINK * LINK) out.push(j);
      }
      return out;
    }
    function spawn(from, hops) {
      var nb = neighbours(from);
      if (!nb.length) return;
      var to = nb[(Math.random() * nb.length) | 0];
      packets.push({ a: from, b: to, t: 0, sp: 0.012 + Math.random() * 0.014, hops: hops });
    }
    function nearest(x, y) {
      var best = -1, bd = 1e12;
      nodes.forEach(function (n, i) { var d = (n.x - x) * (n.x - x) + (n.y - y) * (n.y - y); if (d < bd) { bd = d; best = i; } });
      return best;
    }
    function alpha(hex, a) {
      if (hex.charAt(0) === "#" && (hex.length === 7 || hex.length === 4)) {
        var h = hex.length === 4 ? hex.replace(/#(.)(.)(.)/, "#$1$1$2$2$3$3") : hex;
        return "rgba(" + parseInt(h.slice(1, 3), 16) + "," + parseInt(h.slice(3, 5), 16) + "," + parseInt(h.slice(5, 7), 16) + "," + a + ")";
      }
      return hex;
    }
    var lastSpawn = 0;
    function tick(ts) {
      raf = 0;
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      var i, j, a, b, dx, dy, d2;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        if (mouse.on) {
          dx = mouse.x - a.x; dy = mouse.y - a.y; d2 = dx * dx + dy * dy;
          if (d2 < 200 * 200 && d2 > 1) { var f = 0.018 * (1 - Math.sqrt(d2) / 200); a.vx += dx * f * 0.02; a.vy += dy * f * 0.02; }
        }
        a.vx *= 0.985; a.vy *= 0.985;
        var sp = Math.hypot(a.vx, a.vy);
        if (sp < 0.06) { a.vx += (Math.random() - 0.5) * 0.03; a.vy += (Math.random() - 0.5) * 0.03; }
        a.x += a.vx; a.y += a.vy;
        if (a.x < -20) a.x = W + 20; else if (a.x > W + 20) a.x = -20;
        if (a.y < -20) a.y = H + 20; else if (a.y > H + 20) a.y = -20;
        a.glow *= 0.94;
      }
      /* edges */
      ctx.lineWidth = 1;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        for (j = i + 1; j < nodes.length; j++) {
          b = nodes[j]; dx = b.x - a.x; dy = b.y - a.y; d2 = dx * dx + dy * dy;
          if (d2 < LINK * LINK) {
            ctx.strokeStyle = alpha(col.line, (1 - Math.sqrt(d2) / LINK) * 0.55);
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      /* cursor links */
      if (mouse.on) {
        for (i = 0; i < nodes.length; i++) {
          a = nodes[i]; dx = a.x - mouse.x; dy = a.y - mouse.y; d2 = dx * dx + dy * dy;
          if (d2 < 170 * 170) {
            ctx.strokeStyle = alpha(col.accent, (1 - Math.sqrt(d2) / 170) * 0.5);
            ctx.beginPath(); ctx.moveTo(mouse.x, mouse.y); ctx.lineTo(a.x, a.y); ctx.stroke();
            a.glow = Math.max(a.glow, 0.6);
          }
        }
      }
      /* packets */
      if (ts - lastSpawn > 260 && packets.length < 26) { lastSpawn = ts; spawn((Math.random() * nodes.length) | 0, 2 + ((Math.random() * 3) | 0)); }
      for (i = packets.length - 1; i >= 0; i--) {
        var p = packets[i];
        a = nodes[p.a]; b = nodes[p.b];
        if (!a || !b) { packets.splice(i, 1); continue; }
        p.t += p.sp;
        var x = a.x + (b.x - a.x) * p.t, y = a.y + (b.y - a.y) * p.t;
        var tx = a.x + (b.x - a.x) * Math.max(0, p.t - 0.22), ty = a.y + (b.y - a.y) * Math.max(0, p.t - 0.22);
        var g = ctx.createLinearGradient(tx, ty, x, y);
        g.addColorStop(0, alpha(col.accent, 0)); g.addColorStop(1, alpha(col.accent, 0.85));
        ctx.strokeStyle = g; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = col.accent; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 6.283); ctx.fill();
        if (p.t >= 1) {
          b.glow = 1;
          packets.splice(i, 1);
          if (p.hops > 0) spawn(p.b, p.hops - 1);
        }
      }
      ctx.lineWidth = 1;
      /* nodes */
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        if (a.glow > 0.05) {
          ctx.fillStyle = alpha(a.glow > 0.8 ? col.live : col.accent, a.glow * 0.22);
          ctx.beginPath(); ctx.arc(a.x, a.y, a.r + 7 * a.glow, 0, 6.283); ctx.fill();
        }
        ctx.fillStyle = a.glow > 0.3 ? col.accent : alpha(col.node, a.hub ? 0.9 : 0.6);
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.283); ctx.fill();
        if (a.hub) { ctx.strokeStyle = alpha(col.node, 0.35); ctx.beginPath(); ctx.arc(a.x, a.y, a.r + 3.5, 0, 6.283); ctx.stroke(); }
      }
      /* click bursts: expanding ring */
      for (i = bursts.length - 1; i >= 0; i--) {
        var bu = bursts[i]; bu.r += 2.4; bu.a *= 0.94;
        ctx.strokeStyle = alpha(col.accent, bu.a);
        ctx.beginPath(); ctx.arc(bu.x, bu.y, bu.r, 0, 6.283); ctx.stroke();
        if (bu.a < 0.03) bursts.splice(i, 1);
      }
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
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) play(); else pause(); }).observe(hero);
    }
    if (finePointer) {
      hero.addEventListener("pointermove", function (e) { var r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true; }, { passive: true });
      hero.addEventListener("pointerleave", function () { mouse.on = false; });
      hero.addEventListener("click", function (e) {
        if (e.target.closest("a,button")) return;
        var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        bursts.push({ x: x, y: y, r: 4, a: 0.7 });
        var n = nearest(x, y);
        if (n >= 0) { nodes[n].glow = 1; for (var k = 0; k < 5; k++) spawn(n, 4); }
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
  var hud = $("#hud");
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
