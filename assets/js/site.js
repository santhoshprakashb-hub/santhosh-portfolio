/* site.js — everything that isn't the 3D model.
   The page is complete without this file: it only adds motion, tabs, the toolbox readout,
   the command menu and copy-to-clipboard on top of HTML that already reads correctly. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };

  /* ------------------------------------------------ toast */
  var toastEl = $("#toast"), toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove("on"); }, 2200);
  }

  /* ------------------------------------------------ copy email */
  function copy(text, btn) {
    function done(ok) {
      toast(ok ? "Copied " + text : "Press Ctrl C to copy");
      if (btn && ok) { var o = btn.textContent; btn.textContent = "Copied"; btn.classList.add("done"); setTimeout(function () { btn.textContent = o; btn.classList.remove("done"); }, 1800); }
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallback()); });
    else done(fallback());
    function fallback() {
      try { var t = doc.createElement("textarea"); t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0"; doc.body.appendChild(t); t.select(); var ok = doc.execCommand("copy"); t.remove(); return ok; } catch (e) { return false; }
    }
  }
  $$("[data-copy]").forEach(function (b) { b.addEventListener("click", function () { copy(b.getAttribute("data-copy"), b); }); });

  /* ------------------------------------------------ header state + scroll progress + scroll spy */
  var hdr = $("#hdr"), prog = $("#progress");
  var navLinks = $$(".nav a");
  var sections = navLinks.map(function (a) { return $(a.getAttribute("href")); }).filter(Boolean);
  var darkZones = $$(".night, .contact");
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = window.scrollY, h = root.scrollHeight - innerHeight;
      hdr.classList.toggle("solid", y > 24);
      if (prog) prog.style.transform = "scaleX(" + (h > 0 ? y / h : 0) + ")";
      var over = darkZones.some(function (z) { var r = z.getBoundingClientRect(); return r.top <= 32 && r.bottom >= 32; });
      hdr.classList.toggle("over-night", over);
      var cur = null;
      sections.forEach(function (s) { if (s.getBoundingClientRect().top <= innerHeight * 0.35) cur = s; });
      navLinks.forEach(function (a) {
        var on = cur && a.getAttribute("href") === "#" + cur.id;
        a.classList.toggle("active", !!on);
        if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
      timeline();
    });
  }
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);

  /* ------------------------------------------------ mobile menu */
  var sheet = $("#sheet"), menuBtn = $("#menuBtn"), sheetClose = $("#sheetClose");
  function setSheet(open) {
    sheet.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    doc.body.style.overflow = open ? "hidden" : "";
    if (open) setTimeout(function () { sheetClose.focus(); }, 50); else menuBtn.focus({ preventScroll: true });
  }
  if (sheet && menuBtn) {
    menuBtn.addEventListener("click", function () { setSheet(true); });
    sheetClose.addEventListener("click", function () { setSheet(false); });
    $$("a", sheet).forEach(function (a) { a.addEventListener("click", function () { if (a.getAttribute("href").charAt(0) === "#") setSheet(false); }); });
    sheet.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setSheet(false);
      if (e.key === "Tab") trap(e, sheet);
    });
  }
  function trap(e, box) {
    var f = $$("a[href], button:not([disabled]), input", box).filter(function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ------------------------------------------------ reveals + counters + diagram draw
     A sweep, not just an observer: anything whose top has passed the fold is shown,
     so a fast scroll or a jump link can never leave content invisible. */
  var pending = $$(".rv, .dgm, [data-count], .portrait");
  function sweep() {
    if (!pending.length) return;
    var fold = innerHeight * 0.92;
    pending = pending.filter(function (el) {
      if (el.getBoundingClientRect().top < fold) { show(el); return false; }
      return true;
    });
  }
  function show(el) {
    if (el.classList.contains("dgm")) el.classList.add("drawn");
    if (el.hasAttribute("data-count")) count(el);
    el.classList.add("in");
  }
  if (reduce) { pending.forEach(show); pending = []; }
  else {
    addEventListener("scroll", sweep, { passive: true });
    addEventListener("resize", sweep);
    addEventListener("hashchange", function () { setTimeout(sweep, 60); });
    sweep();
    setTimeout(sweep, 400);
  }

  function count(el) {
    if (reduce || el.dataset.done) return;
    el.dataset.done = "1";
    var to = parseFloat(el.getAttribute("data-count")), pre = el.getAttribute("data-prefix") || "", suf = el.getAttribute("data-suffix") || "";
    var final = el.textContent, t0 = null, dur = 1400;
    var fmt = function (n) { return pre + Math.round(n).toLocaleString("en-US") + suf; };
    el.textContent = fmt(0);
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(to * e);
      if (p < 1) requestAnimationFrame(step); else el.textContent = final;
    }
    requestAnimationFrame(step);
  }

  /* ------------------------------------------------ experience line fills as you read */
  var tl = $("[data-tl]"), tlFill = tl && $(".tl-fill", tl);
  function timeline() {
    if (!tlFill) return;
    var r = tl.getBoundingClientRect();
    var p = Math.max(0, Math.min(1, (innerHeight * 0.6 - r.top) / r.height));
    tlFill.style.height = (p * 100).toFixed(2) + "%";
  }

  /* ------------------------------------------------ product shot follows the cursor */
  if (!reduce && matchMedia("(pointer: fine)").matches) {
    $$("[data-tilt]").forEach(function (a) {
      var inner = $(".shot-in", a);
      a.addEventListener("pointermove", function (e) {
        var r = a.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        inner.style.setProperty("--ry", ((x - 0.5) * 10).toFixed(2) + "deg");
        inner.style.setProperty("--rx", ((0.5 - y) * 8).toFixed(2) + "deg");
        inner.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
        inner.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
      });
      a.addEventListener("pointerleave", function () { inner.style.removeProperty("--ry"); inner.style.removeProperty("--rx"); });
    });
  }

  /* ------------------------------------------------ decision records: tabs with arrow keys */
  $$("[data-adr]").forEach(function (box) {
    var tabs = $$("[role=tab]", box), panels = $$("[role=tabpanel]", box);
    function select(i, focus, user) {
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        panels[k].hidden = !on;
        if (on) { panels[k].classList.remove("anim"); void panels[k].offsetWidth; panels[k].classList.add("anim"); }
      });
      if (focus) tabs[i].focus({ preventScroll: true });
      /* on phones the tabs scroll sideways: bring the chosen one into view without moving the page */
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

  /* ------------------------------------------------ toolbox: tool → where it shipped */
  var PROJ = {
    saarc: ["SAARC platform · netKampuss", "#case-saarc", "2025 –"],
    alpha: ["Alphanow · banking assistant", "#case-alphanow", "2023 – 25"],
    cloud: ["Cloudmatiq · multi-cloud", "#case-cloudmatiq", "2020 – 22"],
    optimal: ["Performance tooling · Optimal10", "#earlier", "2023 – 25"],
    esko: ["Monolith to microservices · Esko", "#earlier", "2022 – 23"],
    qehnelo: ["Qehnelo · geospatial", "#earlier", "2020"],
    atbooks: ["atBooks · MSME finance", "#earlier", "2019 – 20"],
    lab: ["Lab · Kaveri projects", "#lab", "2026"]
  };
  var tools = $("[data-tools]");
  if (tools) {
    var chips = $$("button.chip", tools), roT = $("#roTitle"), roB = $("#roBody"), roL = $("#roList");
    var initial = { t: roT.textContent, b: roB.textContent };
    chips.forEach(function (c) {
      c.setAttribute("aria-pressed", "false");
      c.addEventListener("click", function () {
        var was = c.getAttribute("aria-pressed") === "true";
        chips.forEach(function (o) { o.setAttribute("aria-pressed", "false"); o.classList.remove("rel"); });
        roL.innerHTML = "";
        if (was) { tools.classList.remove("filtering"); roT.textContent = initial.t; roB.textContent = initial.b; return; }
        c.setAttribute("aria-pressed", "true");
        tools.classList.add("filtering");
        var ps = (c.getAttribute("data-p") || "").split(/\s+/).filter(Boolean);
        roT.textContent = c.textContent;
        roB.textContent = ps.length === 1 ? "Shipped in one project on this page:" : "Shipped in " + ps.length + " projects on this page:";
        ps.forEach(function (p) {
          var d = PROJ[p]; if (!d) return;
          var li = doc.createElement("li"), a = doc.createElement("a"), s = doc.createElement("span");
          a.href = d[1]; a.textContent = d[0]; s.textContent = d[2];
          li.appendChild(a); li.appendChild(s); roL.appendChild(li);
        });
        /* related: tools that share a project with this one */
        chips.forEach(function (o) {
          if (o === c) return;
          var op = (o.getAttribute("data-p") || "").split(/\s+/);
          if (ps.length === 1 && op.indexOf(ps[0]) > -1) o.classList.add("rel");
        });
        if (innerWidth < 960) $("#readout").scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
      });
    });
  }

  /* ------------------------------------------------ command menu (Ctrl K / ⌘K / "/") */
  var cmdk = $("#cmdk"), input = $("#cmdkInput"), list = $("#cmdkList");
  var ITEMS = [
    ["About", "Section", "#about"], ["Selected work", "Section", "#work"],
    ["netKampuss and the 30+ college migration", "Case study", "#case-saarc"],
    ["Alphanow, the banking assistant", "Case study", "#case-alphanow"],
    ["Cloudmatiq, 300,000 VMs", "Case study", "#case-cloudmatiq"],
    ["Earlier work", "Section", "#earlier"], ["Lab: MCP and RAG evals", "Section", "#lab"],
    ["Architecture decisions", "Section", "#decisions"], ["Experience", "Section", "#experience"],
    ["Toolbox", "Section", "#toolbox"], ["Contact", "Section", "#contact"],
    ["Copy email address", "Action", function () { copy("hello@santhoshb.com"); }],
    ["Write an email", "Action", "mailto:hello@santhoshb.com"],
    ["Open CV (PDF)", "Action", "assets/Santhosh_B_Technical_Lead_Resume.pdf"],
    ["LinkedIn", "Link", "https://www.linkedin.com/in/santhosh-b-3b7562365"],
    ["GitHub", "Link", "https://github.com/santhoshprakashb-hub"],
    ["netkampuss.com", "Link", "https://www.netkampuss.com/"]
  ];
  var sel = 0, shown = [], lastFocus = null;
  function render() {
    var q = input.value.trim().toLowerCase();
    shown = ITEMS.filter(function (it) { return !q || (it[0] + " " + it[1]).toLowerCase().indexOf(q) > -1 || (q === "migration" && /saarc/.test(String(it[2]))) || (q === "email" && /mail|email/i.test(it[0])); });
    sel = Math.min(sel, Math.max(0, shown.length - 1));
    list.innerHTML = "";
    if (!shown.length) { var e = doc.createElement("li"); e.className = "empty"; e.textContent = "Nothing matches. Try “work” or “email”."; list.appendChild(e); input.removeAttribute("aria-activedescendant"); return; }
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
  function openK() { lastFocus = doc.activeElement; cmdk.hidden = false; input.value = ""; sel = 0; render(); input.focus(); doc.body.style.overflow = "hidden"; }
  function closeK() { cmdk.hidden = true; doc.body.style.overflow = ""; if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }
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
    var mac = /Mac|iPhone|iPad/.test(navigator.platform || "");
    if (mac) $$("[data-cmdk] kbd").forEach(function (k) { k.textContent = "⌘K"; });
  }

  var yr = $("#yr"); if (yr) yr.textContent = String(new Date().getFullYear());
  onScroll();
})();
