(function () {
  "use strict";

  var root = document.documentElement;
  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var reduce = !!(mq && mq.matches);

  /* ---------------------------------------------------------- theme */
  var btns = [document.getElementById("themeToggleRail"), document.getElementById("themeToggleTop")].filter(Boolean);
  function currentIsDark() {
    var t = root.getAttribute("data-theme");
    if (t === "dark") return true;
    if (t === "light") return false;
    /* CSS is dark-first: bare :root is dark; light applies only under
       prefers-color-scheme: light. Mirror that exactly. */
    return !(window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches);
  }
  function paintBtns() {
    var dark = currentIsDark();
    btns.forEach(function (b) {
      var long = b.id === "themeToggleRail";
      b.textContent = dark ? (long ? "Light mode" : "Light") : (long ? "Dark mode" : "Dark");
      b.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    });
  }
  try {
    var saved = localStorage.getItem("sb-theme");
    if (saved === "dark" || saved === "light") root.setAttribute("data-theme", saved);
  } catch (e) {}
  paintBtns();
  btns.forEach(function (b) {
    b.addEventListener("click", function () {
      var next = currentIsDark() ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("sb-theme", next); } catch (e) {}
      paintBtns();
    });
  });

  /* ---------------------------------------------- scroll progress bar */
  var bar = document.getElementById("progress");
  if (bar) {
    var ticking = false;
    function draw() {
      ticking = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(draw); }
    }, { passive: true });
    window.addEventListener("resize", draw, { passive: true });
    draw();
  }

  /* ------------------------------------------------- project filters */
  var filterBar = document.getElementById("filters");
  var cards = Array.prototype.slice.call(document.querySelectorAll("#projects .proj"));
  var subHead = document.querySelector("#projects .sub-head");
  if (filterBar) {
    filterBar.addEventListener("click", function (ev) {
      var btn = ev.target.closest(".filter");
      if (!btn) return;
      var f = btn.getAttribute("data-f");
      Array.prototype.forEach.call(filterBar.querySelectorAll(".filter"), function (b) {
        b.setAttribute("aria-pressed", String(b === btn));
      });
      var shownBelow = 0;
      cards.forEach(function (c) {
        var cats = (c.getAttribute("data-cat") || "").split(/\s+/);
        var show = f === "all" || cats.indexOf(f) !== -1;
        if (show && c.hidden && !reduce) {
          c.classList.remove("popping");
          void c.offsetWidth;
          c.classList.add("popping");
        }
        c.hidden = !show;
        if (show && c.classList.contains("compact")) shownBelow++;
      });
      /* hide the "Earlier work" divider when nothing sits under it */
      if (subHead) subHead.hidden = shownBelow === 0;
    });
  }

  /* ------------------------------------------------------ scroll spy */
  var links = Array.prototype.slice.call(document.querySelectorAll("#railnav a"));
  var sections = links
    .map(function (a) { return document.querySelector(a.getAttribute("href")); })
    .filter(Boolean);
  if (sections.length && "IntersectionObserver" in window) {
    var seen = {};
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { seen[en.target.id] = en.intersectionRatio; });
      var bestId = null, best = -1;
      sections.forEach(function (sec) {
        var r = seen[sec.id] || 0;
        if (r > best) { best = r; bestId = sec.id; }
      });
      links.forEach(function (a) {
        a.classList.toggle("active", a.getAttribute("href") === "#" + bestId);
      });
    }, { rootMargin: "-15% 0px -55% 0px", threshold: [0, 0.15, 0.4, 0.75, 1] });
    sections.forEach(function (sec) { spy.observe(sec); });
  }

  /* ------------------------------------------------------ copy email */
  var copyBtn = document.getElementById("copyEmail");
  var emailVal = document.getElementById("emailVal");
  if (copyBtn && emailVal) {
    copyBtn.addEventListener("click", function () {
      var text = emailVal.textContent.trim();
      function flash(label) {
        copyBtn.textContent = label;
        setTimeout(function () { copyBtn.textContent = "Copy"; }, 1800);
      }
      function fallback() {
        try {
          var r = document.createRange();
          r.selectNodeContents(emailVal);
          var sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(r);
          flash("Selected");
        } catch (e) {}
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { flash("Copied"); }, fallback);
      } else {
        fallback();
      }
    });
  }

  /* ---------------------------------------------------------- motion
     Everything below only ever ADDS animation. With JS off, or with
     reduced motion requested, the page renders complete and static. */
  if (reduce || !("IntersectionObserver" in window)) return;

  var vh = window.innerHeight;

  /* reveal-on-scroll for anything starting below the fold */
  var groups = [
    ["#capabilities .pillar", 1],
    ["#work .sec-head", 0],
    ["#work .filters", 0],
    ["#projects > .proj", 0],
    ["#projects > .sub-head", 0],
    ["#experience .sec-head", 0],
    ["#experience .tl-item", 1],
    ["#stack .sec-head", 0],
    ["#stack .row", 1],
    ["#practice .sec-head", 0],
    ["#practice .pr", 1],
    ["#contact .sec-head", 0],
    ["#contact .cc", 1]
  ];
  var pending = [];
  groups.forEach(function (g) {
    var nodes = Array.prototype.slice.call(document.querySelectorAll(g[0]));
    var i = 0;
    nodes.forEach(function (n) {
      if (n.getBoundingClientRect().top < vh - 40) return; /* already on screen: leave it alone */
      n.classList.add("reveal");
      if (g[1]) { n.style.setProperty("--i", String(i % 4)); i++; }
      pending.push(n);
    });
  });

  /* A sweep, not an observer: anything whose top has passed the fold is
     revealed, so no element can be left invisible by a fast scroll, a
     resize, or a missed callback. The list empties as it goes. */
  function sweep() {
    var limit = window.innerHeight * 0.94;
    for (var i = pending.length - 1; i >= 0; i--) {
      if (pending[i].getBoundingClientRect().top < limit) {
        pending[i].classList.add("in");
        pending.splice(i, 1);
      }
    }
    if (!pending.length) {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    }
  }
  function onScroll() { sweep(); }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  sweep();

  /* diagrams: draw themselves once, the first time they are seen */
  var dgPending = [];
  Array.prototype.forEach.call(document.querySelectorAll(".dgm[data-anim]"), function (d) {
    if (d.getBoundingClientRect().top < vh - 40) return;
    d.classList.add("anim");
    dgPending.push(d);
  });
  function dgSweep() {
    var limit = window.innerHeight * 0.88;
    for (var i = dgPending.length - 1; i >= 0; i--) {
      if (dgPending[i].getBoundingClientRect().top < limit) {
        dgPending[i].classList.add("in");
        dgPending.splice(i, 1);
      }
    }
    if (!dgPending.length) {
      window.removeEventListener("scroll", onDgScroll);
      window.removeEventListener("resize", onDgScroll);
    }
  }
  function onDgScroll() { dgSweep(); }
  window.addEventListener("scroll", onDgScroll, { passive: true });
  window.addEventListener("resize", onDgScroll, { passive: true });
  dgSweep();

  /* stat counters — the real number is already in the HTML */
  var statEls = Array.prototype.slice.call(document.querySelectorAll(".stat-n"));
  statEls.forEach(function (el) {
    var raw = el.textContent.trim();
    var m = raw.match(/^([\d,]+)(\D*)$/);
    if (!m) return;
    var grouped = m[1].indexOf(",") !== -1;
    var target = parseInt(m[1].replace(/,/g, ""), 10), suffix = m[2];
    if (!isFinite(target)) return;
    function fmt(n) { return grouped ? n.toLocaleString("en-US") : String(n); }
    var t0 = null, dur = 1100;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur);
      var eased = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(Math.round(target * eased)) + suffix;
      if (k < 1) window.requestAnimationFrame(step);
      else el.textContent = raw;
    }
    el.textContent = fmt(0) + suffix;
    window.requestAnimationFrame(step);
  });
})();
