/* robot.js: Byte, a floating guide that explains each section,
   with an optional child-like voice from the browser's speech engine. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var narrow = function () { return window.innerWidth <= 700; };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* what Byte says in each section: written for a child's voice */
  var SAY = {
    profile: { t: "Hello", s: "Hi, I'm <b>Byte</b>, Santhosh's robot helper! Santhosh designs big computer systems, and then he builds them too. He leads a team of <b>12 engineers</b> in Coimbatore, and his school and college app helps <b>139,485 students</b>!" },
    capabilities: { t: "Superpowers", s: "These are Santhosh's four superpowers! He plans how big software fits together, he builds the engines behind apps, he teaches computers to answer questions with <b>AI</b>, and he helps his whole team grow." },
    work: { t: "Projects", s: "Here are seven projects! The newest one moved <b>30+ colleges</b> from an old system to a brand new one without losing a single record. Wow! Press the buttons on top to filter them." },
    lab: { t: "Lab", s: "This is Santhosh's lab! He builds real projects in public for a pretend college, and the computer tests them every time he changes something. If a score drops, the test turns <b>red</b>." },
    decisions: { t: "Big decisions", s: "Grown-up engineers write down <b>why</b> they chose something. Santhosh wrote four of these. My favourite one: an AI robot like me can suggest a change, but a real person must say yes first. Smart, right?" },
    experience: { t: "Journey", s: "Santhosh started as an intern in <b>2017</b>. Then he became an engineer, then a senior engineer, and now he is a <b>technical lead</b>! Watch the line fill up as you scroll, just like a rocket launch." },
    stack: { t: "Toolbox", s: "This is Santhosh's toolbox! <b>TypeScript</b>, <b>Angular</b>, <b>Flutter</b>, <b>PostgreSQL</b>, AI tools and lots more. He picks the right tool for every job." },
    practice: { t: "How he works", s: "This is how Santhosh works. Every decision gets an owner, he builds with AI helpers like me, and he helps other developers become leaders too." },
    terminal: { t: "Secret computer", s: "Ooh, a secret computer! Type <b>whoami</b> or <b>projects</b> and press enter. Psst... try <b>sudo hire santhosh</b>!" },
    contact: { t: "Say hello", s: "Want to talk to Santhosh? Copy his email or visit his LinkedIn. He would love to hear from you. Bye bye, and thanks for visiting!" }
  };
  var ORDER = ["profile", "capabilities", "work", "lab", "decisions", "experience", "stack", "practice", "terminal", "contact"];

  /* ---------------------------------------------------------- markup */
  var SVG =
    '<div class="rb-fig" aria-hidden="true">' +
    '<picture class="rb-body"><source srcset="assets/img/byte-body.webp" type="image/webp"><img src="assets/img/byte-body.png" alt="" width="240" height="279" draggable="false"></picture>' +
    '<picture class="rb-arm"><source srcset="assets/img/byte-arm.webp" type="image/webp"><img src="assets/img/byte-arm.png" alt="" width="240" height="279" draggable="false"></picture>' +
    '</div>';

  var wrap = document.createElement("div");
  wrap.className = "rb-wrap";
  wrap.innerHTML =
    '<button class="rb-bot" type="button" aria-label="Chat with Byte, your guide" title="Chat with Byte" aria-expanded="true">' +
    '<div class="rb-float">' + SVG + '</div><span class="rb-shadow"></span></button>' +
    '<div class="rb-bubble" role="region" aria-label="Byte explains this section">' +
    '<div class="rb-head"><span class="rb-name">Byte</span><span class="rb-chip" id="rbChip">hello</span>' +
    '<button class="rb-x" type="button" aria-label="Hide Byte\'s message">×</button></div>' +
    '<p class="rb-text" id="rbText"></p>' +
    '<div class="rb-ctl">' +
    '<button class="rb-btn" type="button" id="rbVoice" aria-pressed="false"><svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M2 6h3l4-3v10L5 10H2z"/><path d="M11 5.5a3.5 3.5 0 0 1 0 5" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg><span>Talk to me</span></button>' +
    '<button class="rb-btn" type="button" id="rbReplay">Replay</button>' +
    '<button class="rb-btn" type="button" id="rbNext">Next ›</button>' +
    '</div></div>';
  document.body.appendChild(wrap);

  var bot = wrap.querySelector(".rb-bot");
  var bubble = wrap.querySelector(".rb-bubble");
  var textEl = wrap.querySelector("#rbText");
  var chipEl = wrap.querySelector("#rbChip");
  var voiceBtn = wrap.querySelector("#rbVoice");

  /* ---------------------------------------------------------- voice */
  var synth = window.speechSynthesis;
  var canSpeak = !!(synth && window.SpeechSynthesisUtterance);
  var voiceOn = canSpeak && store.get("sb-byte-voice") === "on";
  var chosen = null;
  function pickVoice() {
    if (!canSpeak) return null;
    var vs = synth.getVoices().filter(function (v) { return /^en/i.test(v.lang); });
    if (!vs.length) return null;
    /* male voices first (Windows, macOS, Chrome, Edge), then any English voice */
    var prefs = [/justin|kevin/i, /guy|davis|tony|jason|eric|christopher|ryan|brian|andrew/i, /david|mark|james|george|ravi|prabhat/i,
                 /google uk english male/i, /daniel|alex|fred|aaron|arthur|rishi|oliver|thomas/i, /\bmale\b/i];
    for (var i = 0; i < prefs.length; i++) {
      var m = vs.filter(function (v) { return prefs[i].test(v.name) || prefs[i].test(v.lang); })[0];
      if (m) return m;
    }
    return vs[0];
  }
  if (canSpeak) {
    chosen = pickVoice();
    if (synth.addEventListener) synth.addEventListener("voiceschanged", function () { chosen = pickVoice(); });
  } else {
    voiceBtn.hidden = true;
  }
  function plain(html) { var d = document.createElement("div"); d.innerHTML = html; return d.textContent.replace(/\.\.\./g, ","); }
  function stopVoice() { if (canSpeak) synth.cancel(); bot.classList.remove("talking"); }
  function speak(html) {
    if (!canSpeak || !voiceOn) return;
    synth.cancel();
    var u = new SpeechSynthesisUtterance(plain(html));
    if (chosen) u.voice = chosen;
    u.lang = chosen ? chosen.lang : "en-US";
    u.pitch = 1.45;   /* a male voice, pitched up to sound like a young boy */
    u.rate = 1.04;
    u.volume = 1;
    u.onstart = function () { bot.classList.add("talking"); };
    u.onend = u.onerror = function () { bot.classList.remove("talking"); };
    synth.speak(u);
  }
  function paintVoice() {
    voiceBtn.classList.toggle("on", voiceOn);
    voiceBtn.classList.toggle("nudge", !voiceOn && !store.get("sb-byte-voice"));
    voiceBtn.setAttribute("aria-pressed", String(voiceOn));
    voiceBtn.querySelector("span").textContent = voiceOn ? "Voice on" : "Talk to me";
  }
  voiceBtn.addEventListener("click", function () {
    voiceOn = !voiceOn;
    store.set("sb-byte-voice", voiceOn ? "on" : "off");
    paintVoice();
    if (voiceOn) speak(SAY[current].s); else stopVoice();
  });
  paintVoice();

  /* ---------------------------------------------------------- bubble */
  var current = null, typeTimer = null, autoHide = null;
  var minimised = true;   /* the chat opens only when the visitor clicks Byte */
  function showBubble(show) {
    minimised = !show;
    bubble.hidden = !show;
    bot.setAttribute("aria-expanded", String(show));
    store.set("sb-byte-min", show ? "0" : "1");
    if (!show) stopVoice();
  }
  function typeOut(html) {
    clearTimeout(typeTimer);
    if (reduce) { textEl.innerHTML = html; return; }
    /* type the plain text, then swap in the formatted version */
    var i = 0;
    var full = document.createElement("div"); full.innerHTML = html; var target = full.textContent;
    (function step() {
      i = Math.min(target.length, i + 3);
      textEl.textContent = target.slice(0, i);
      if (i < target.length) typeTimer = setTimeout(step, 16);
      else textEl.innerHTML = html;
    })();
  }
  function hop() {
    if (reduce) return;
    bot.classList.remove("hop"); void bot.offsetWidth; bot.classList.add("hop");
    setTimeout(function () { bot.classList.remove("hop"); }, 700);
  }
  function wave() {
    if (reduce) return;
    bot.classList.remove("waving"); void bot.offsetWidth; bot.classList.add("waving");
    setTimeout(function () { bot.classList.remove("waving"); }, 2700);
  }
  function say(id, force) {
    if (!SAY[id] || (id === current && !force)) return;
    current = id;
    chipEl.textContent = (ORDER.indexOf(id) + 1 < 10 ? "0" : "") + (ORDER.indexOf(id) + 1) + " · " + SAY[id].t;
    hop();
    if (id === "profile" || id === "contact") wave();
    if (minimised) return;
    typeOut(SAY[id].s);
    speak(SAY[id].s);
    clearTimeout(autoHide);
    if (narrow() && !voiceOn) autoHide = setTimeout(function () { showBubble(false); }, 11000);
  }

  bot.addEventListener("click", function () {
    if (bubble.hidden) { showBubble(true); var id = current || "profile"; current = null; say(id, true); }
    else showBubble(false);
  });
  wrap.querySelector(".rb-x").addEventListener("click", function () { showBubble(false); });
  wrap.querySelector("#rbReplay").addEventListener("click", function () { var id = current; current = null; say(id, true); });
  wrap.querySelector("#rbNext").addEventListener("click", function () {
    var i = ORDER.indexOf(current), next = ORDER[(i + 1) % ORDER.length];
    var el = document.getElementById(next);
    if (el) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    say(next, true);
  });

  /* ---------------------------------------------------------- follow the sections */
  var settle = null;
  function activeSection() {
    var a = document.querySelector("#railnav a.active") || document.querySelector("#topnav a.active");
    if (a) return a.getAttribute("href").slice(1);
    var best = "profile", line = window.innerHeight * 0.35;
    ORDER.forEach(function (id) { var el = document.getElementById(id); if (el && el.getBoundingClientRect().top < line) best = id; });
    return best;
  }
  window.addEventListener("scroll", function () {
    clearTimeout(settle);
    settle = setTimeout(function () { say(activeSection()); }, 650);
  }, { passive: true });

  /* the hologram tilts toward the pointer */
  if (!reduce && window.matchMedia && window.matchMedia("(pointer:fine)").matches) {
    var holo = wrap.querySelector(".rb-fig");
    document.addEventListener("pointermove", function (e) {
      var r = bot.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 500)), dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 500));
      holo.style.transform = "perspective(400px) rotateY(" + (dx * 14).toFixed(1) + "deg) rotateX(" + (-dy * 10).toFixed(1) + "deg)";
    }, { passive: true });
  }

  /* start: wait for the boot screen to finish */
  bubble.hidden = true; bot.setAttribute("aria-expanded", "false");
  var startDelay = root.classList.contains("boot") ? 1700 : 500;
  wrap.hidden = true;
  setTimeout(function () {
    wrap.hidden = false;
    say(activeSection(), true);
    wave();
    /* a friendly wave now and then while the chat is closed */
    setInterval(function () { if (minimised && !document.hidden) wave(); }, 22000);
  }, startDelay);
})();
