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
    decisions: { t: "Big decisions", s: "Grown-up engineers write down <b>why</b> they chose something. Santhosh wrote four of these. My favourite one: an AI robot like me can suggest a change, but a real person must say yes first. Smart, right?" },
    experience: { t: "Journey", s: "Santhosh started as an intern in <b>2017</b>. Then he became an engineer, then a senior engineer, and now he is a <b>technical lead</b>! Watch the line fill up as you scroll, just like a rocket launch." },
    stack: { t: "Toolbox", s: "This is Santhosh's toolbox! <b>TypeScript</b>, <b>Angular</b>, <b>Flutter</b>, <b>PostgreSQL</b>, AI tools and lots more. He picks the right tool for every job." },
    practice: { t: "How he works", s: "This is how Santhosh works. Every decision gets an owner, he builds with AI helpers like me, and he helps other developers become leaders too." },
    terminal: { t: "Secret computer", s: "Ooh, a secret computer! Type <b>whoami</b> or <b>projects</b> and press enter. Psst... try <b>sudo hire santhosh</b>!" },
    contact: { t: "Say hello", s: "Want to talk to Santhosh? Copy his email or visit his LinkedIn. He would love to hear from you. Bye bye, and thanks for visiting!" }
  };
  var ORDER = ["profile", "capabilities", "work", "decisions", "experience", "stack", "practice", "terminal", "contact"];

  /* ---------------------------------------------------------- markup */
  var SVG =
    '<svg viewBox="0 0 120 152" aria-hidden="true" focusable="false">' +
    '<defs><linearGradient id="rbShell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#D3DCE8"/></linearGradient>' +
    '<radialGradient id="rbVisor" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#26324A"/><stop offset="1" stop-color="#070B14"/></radialGradient></defs>' +
    /* thruster */
    '<ellipse class="rb-glow" cx="60" cy="140" rx="14" ry="6"/>' +
    '<path class="rb-thrust rb-acc" d="M52 128 Q60 150 68 128 Z" opacity=".8"/>' +
    /* antenna */
    '<line x1="60" y1="22" x2="60" y2="9" stroke="#9AA8BC" stroke-width="3" stroke-linecap="round"/>' +
    '<circle class="rb-glow" cx="60" cy="7" r="7"/><circle class="rb-tip rb-acc" cx="60" cy="7" r="4.5"/>' +
    /* resting arm */
    '<rect x="21" y="92" width="13" height="27" rx="6.5" fill="url(#rbShell)" stroke="#B9C4D3" stroke-width="1" transform="rotate(14 27 94)"/>' +
    '<circle cx="22" cy="120" r="6" fill="#2B3A55"/>' +
    /* body */
    '<rect x="32" y="86" width="56" height="44" rx="20" fill="url(#rbShell)" stroke="#B9C4D3" stroke-width="1"/>' +
    '<path d="M38 112 Q60 122 82 112" stroke="#2B3A55" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>' +
    '<circle cx="60" cy="102" r="8.5" fill="#2B3A55"/><circle class="rb-acc" cx="60" cy="102" r="5"/><circle class="rb-glow" cx="60" cy="102" r="8"/>' +
    /* waving arm */
    '<g class="rb-arm"><rect x="86" y="70" width="13" height="30" rx="6.5" fill="url(#rbShell)" stroke="#B9C4D3" stroke-width="1" transform="rotate(-24 92 98)"/>' +
    '<circle cx="104" cy="68" r="7" fill="#2B3A55"/><circle class="rb-acc" cx="104" cy="68" r="2.6" opacity=".9"/></g>' +
    /* head */
    '<circle cx="15" cy="52" r="10" fill="#2B3A55"/><circle class="rb-acc" cx="13" cy="52" r="5"/>' +
    '<circle cx="105" cy="52" r="10" fill="#2B3A55"/><circle class="rb-acc" cx="107" cy="52" r="5"/>' +
    '<rect x="17" y="20" width="86" height="66" rx="31" fill="url(#rbShell)" stroke="#B9C4D3" stroke-width="1"/>' +
    '<path d="M30 28 Q44 21 60 21" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/>' +
    '<rect x="27" y="33" width="66" height="42" rx="19" fill="url(#rbVisor)"/>' +
    '<path d="M34 40 Q42 36 50 36" stroke="#FFFFFF" stroke-width="2" fill="none" stroke-linecap="round" opacity=".25"/>' +
    '<g class="rb-eyes-move"><g class="rb-eyes">' +
    '<ellipse class="rb-glow" cx="47" cy="52" rx="8" ry="9"/><ellipse class="rb-glow" cx="73" cy="52" rx="8" ry="9"/>' +
    '<ellipse class="rb-acc" cx="47" cy="52" rx="5.5" ry="6.8"/><ellipse class="rb-acc" cx="73" cy="52" rx="5.5" ry="6.8"/>' +
    '<circle cx="45" cy="49" r="1.6" fill="#FFFFFF" opacity=".9"/><circle cx="71" cy="49" r="1.6" fill="#FFFFFF" opacity=".9"/></g>' +
    '<path class="rb-mouth rb-acc-s" d="M53 64 Q60 69.5 67 64" stroke-width="2.6" stroke-linecap="round"/></g>' +
    '</svg>';

  var wrap = document.createElement("div");
  wrap.className = "rb-wrap";
  wrap.innerHTML =
    '<button class="rb-bot" type="button" aria-label="Byte, your guide. Show or hide what Byte says" aria-expanded="true">' +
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
  var eyes = wrap.querySelector(".rb-eyes-move");

  /* ---------------------------------------------------------- voice */
  var synth = window.speechSynthesis;
  var canSpeak = !!(synth && window.SpeechSynthesisUtterance);
  var voiceOn = canSpeak && store.get("sb-byte-voice") === "on";
  var chosen = null;
  function pickVoice() {
    if (!canSpeak) return null;
    var vs = synth.getVoices().filter(function (v) { return /^en/i.test(v.lang); });
    if (!vs.length) return null;
    var prefs = [/child|kid|junior|ivy|justin/i, /aria|jenny|ana\b|emma/i, /zira|samantha|karen|moira|tessa|female/i, /google uk english female/i, /google us english/i, /en-IN/i];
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
    u.pitch = 1.85;   /* high pitch gives the child-like sound */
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
  var minimised = store.get("sb-byte-min") === "1";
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
    setTimeout(function () { bot.classList.remove("waving"); }, 2200);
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

  /* eyes follow the pointer */
  if (!reduce && window.matchMedia && window.matchMedia("(pointer:fine)").matches) {
    document.addEventListener("pointermove", function (e) {
      var r = bot.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * 0.35;
      var dx = e.clientX - cx, dy = e.clientY - cy, d = Math.max(1, Math.hypot(dx, dy));
      eyes.style.transform = "translate(" + (dx / d * 3).toFixed(2) + "px," + (dy / d * 2.4).toFixed(2) + "px)";
    }, { passive: true });
  }

  /* start: wait for the boot screen to finish */
  if (minimised) { bubble.hidden = true; bot.setAttribute("aria-expanded", "false"); }
  var startDelay = root.classList.contains("boot") ? 1700 : 500;
  wrap.hidden = true;
  setTimeout(function () {
    wrap.hidden = false;
    say(activeSection(), true);
    if (!minimised) wave();
  }, startDelay);
})();
