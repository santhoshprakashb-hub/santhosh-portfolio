/* terminal.js — an interactive shell over the portfolio's content. */
(function () {
  "use strict";
  var out = document.getElementById("termOut");
  var form = document.getElementById("termForm");
  var input = document.getElementById("termInput");
  var chipsEl = document.getElementById("termChips");
  if (!out || !form || !input) return;
  var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var PROMPT = "santhosh@portfolio:~$";

  var D = {
    whoami: [
      "Santhosh B — Technical Lead at SAARC Masts Tech, Coimbatore, India.",
      "Nearly 8 years building multi-tenant SaaS, AI-integrated products and multi-cloud platforms.",
      "Leads a 12-engineer team; owns architecture, the legacy data migration and the AI layer.",
      "Type <b>help</b> to see what else you can ask."
    ],
    stack: {
      backend: "TypeScript · Node.js · Bun · Hapi · Drizzle ORM · Zod · BullMQ · Socket.IO · Python · FastAPI · Kafka · Kong · Logto (OIDC)",
      web: "Angular 20 · NgRx Signals · RxJS · PrimeNG · Tailwind CSS · Vue 3",
      mobile: "Flutter · Riverpod · go_router · Dio · Firebase Cloud Messaging",
      data: "PostgreSQL (sharded, tenant-isolated) · Redis · pgvector · Weaviate · large-scale migration and reconciliation",
      ai: "RAG · small open-weight model fine-tuning (R&D) · conversational AI · IVR · Twilio · WhatsApp Business · Claude Code agents",
      cloud: "AWS (S3, Lambda) · Docker · Kubernetes · VMware · multi-cloud provisioning · Infisical",
      quality: "GitHub Actions · Husky pre-commit/pre-push gates · Biome · SonarQube · Snyk · Sentry · Prometheus p50/p95/p99"
    },
    projects: [
      ["SAARC Platform — netKampuss, Migration & AI", "2025–now", "Multi-tenant ERP: 100 institutions, 139,485 students, 30+ colleges migrated. Live at <a href=\"https://www.netkampuss.com/\" target=\"_blank\" rel=\"noopener\">netkampuss.com</a>"],
      ["Alphanow — Conversational Banking", "2023–25", "Python/FastAPI, RAG on Weaviate, IVR + WhatsApp, 10,000+ pilot requests."],
      ["Cloudmatiq — Multi-cloud SaaS", "2020–22", "128 tenants, 300,000 VMs, 284 cloud accounts, 10,000 parallel VMs."],
      ["Performance Management Tooling", "2023–25", "Node.js/PostgreSQL microservices, Vue 3, AWS Lambda."],
      ["Microservices Migration — Esko", "2022–23", "Monolith to microservices, 14 APIs, performance tuning."],
      ["Qehnelo — Geospatial", "2020", "Vue client rendering GeoServer map layers."],
      ["atBooks — MSME suite", "2019–20", "Monolith to 8 microservices behind Kong."]
    ],
    migration: [
      "<b>V1 → V2 legacy data migration</b>",
      "  scope        30+ colleges · students, staff, fees, exams, attendance, library, hostel, files",
      "  production   ~15 colleges live, loaded in planned overnight waves",
      "  rule         every source row is loaded, rejected with a reason, or archived",
      "  proof        reconciliation = 0 unaccounted · re-run writes 0",
      "  files        copy → verify → delete; every link keeps working",
      "  logins       silent provisioning, one identity per person across colleges",
      "  principle    integrity, accessibility, recoverability before speed"
    ],
    ai: [
      "<b>AI work</b>",
      "  in-product assistant   RAG on pgvector · explains screens · builds reports and dashboards",
      "  files & exports        reads Word/Excel/PDF/images · streams answers · exports PDF/DOCX/XLSX",
      "  write safety           the model drafts, a person approves, the API commits",
      "  R&D                    small self-hosted model fine-tuned on product data to answer and act",
      "  mobile                 next-action reminder agent for students and staff",
      "  earlier                Alphanow: RAG on Weaviate over IVR and WhatsApp (UAE bank pilot)"
    ],
    decisions: [
      "ADR 01  One sharded database, isolated per tenant",
      "ADR 02  pgvector here, Weaviate on Alphanow",
      "ADR 03  Let the model propose, let a person commit",
      "ADR 04  Every row loaded, rejected or archived",
      "Type <b>goto decisions</b> to read the reasoning."
    ],
    experience: [
      "2025–now   Technical Lead · SAARC Masts Tech · Coimbatore",
      "2023–2025  Senior Software Tool Engineer · Optimal10, UK (remote)",
      "2022–2023  Senior Software Tool Engineer · TeamLease — Esko Graphics, Bangalore",
      "2019–2022  Software Engineer → Senior Software Engineer · Aaludra Technologies",
      "2017       Intern & Trainee · GNTS Technologies"
    ],
    education: ["B.E., Computer Science — Arjun College of Technology, Coimbatore (2014–2018)", "Languages: English, Tamil"],
    contact: [
      "email     <a href=\"mailto:santhoshprakashb@gmail.com\">santhoshprakashb@gmail.com</a>",
      "linkedin  <a href=\"https://www.linkedin.com/in/santhosh-b-3b7562365\" target=\"_blank\" rel=\"noopener\">santhosh-b-3b7562365</a>",
      "github    <a href=\"https://github.com/santhoshprakashb-hub\" target=\"_blank\" rel=\"noopener\">santhoshprakashb-hub</a>",
      "phone     <a href=\"tel:+917373348597\">+91 73733 48597</a>",
      "location  Coimbatore, Tamil Nadu, India",
      "open to   Technical Lead, Lead Software Engineer, Architect and Forward Deployed Engineer roles · Coimbatore or Bangalore"
    ]
  };

  var t0 = Date.now(), hist = [], hIdx = -1;
  function esc(t) { return String(t).replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  function print(lines, cls) {
    lines = [].concat(lines);
    var i = 0;
    function next() {
      if (i >= lines.length) { out.scrollTop = out.scrollHeight; return; }
      var p = document.createElement("p");
      if (cls) p.className = cls;
      p.innerHTML = lines[i++];
      out.appendChild(p);
      out.scrollTop = out.scrollHeight;
      if (reduce) next(); else setTimeout(next, 28);
    }
    next();
  }
  function goto(id) {
    var el = document.getElementById(id);
    if (!el) return false;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    return true;
  }

  var cmds = {
    help: function () {
      print([
        "<b>available commands</b>",
        "  whoami                 who I am, in four lines",
        "  stack [area]           backend | web | mobile | data | ai | cloud | quality",
        "  projects               all seven projects",
        "  project &lt;n&gt;            one project, e.g. <b>project 1</b>",
        "  migration              the legacy data migration programme",
        "  ai                     everything AI I've built",
        "  decisions              architecture decision records",
        "  experience             career timeline",
        "  education              degree and languages",
        "  contact                how to reach me",
        "  cv                     open the CV in a new tab",
        "  goto &lt;section&gt;         scroll to a section",
        "  clear                  clear the screen"
      ]);
    },
    whoami: function () { print(D.whoami); },
    about: function () { print(D.whoami); },
    stack: function (a) {
      var k = (a[0] || "").toLowerCase();
      if (k && D.stack[k]) { print("<b>" + k + "</b>  " + D.stack[k]); return; }
      if (k) { print("stack: unknown area '" + esc(k) + "' — try backend, web, mobile, data, ai, cloud or quality", "t-err"); return; }
      print(Object.keys(D.stack).map(function (key) { return "<b>" + (key + "        ").slice(0, 8) + "</b> " + D.stack[key]; }));
    },
    projects: function () {
      print(D.projects.map(function (p, i) { return "<b>" + (i + 1) + "</b>  " + esc(p[0]) + "  <span class=\"t-dim\">" + p[1] + "</span>"; }).concat(["Type <b>project 1</b> for details."]));
    },
    project: function (a) {
      var n = parseInt(a[0], 10);
      var p = D.projects[n - 1];
      if (!p) { print("project: give a number from 1 to " + D.projects.length, "t-err"); return; }
      print(["<b>" + esc(p[0]) + "</b>  <span class=\"t-dim\">" + p[1] + "</span>", "  " + p[2]]);
    },
    migration: function () { print(D.migration); },
    ai: function () { print(D.ai); },
    decisions: function () { print(D.decisions); },
    experience: function () { print(D.experience); },
    education: function () { print(D.education); },
    contact: function () { print(D.contact); },
    cv: function () {
      print("HTTP/1.1 <span class=\"t-ok\">200 OK</span> · opening Santhosh_B_Technical_Lead_Resume.pdf in a new tab");
      window.open("assets/Santhosh_B_Technical_Lead_Resume.pdf", "_blank", "noopener");
    },
    goto: function (a) {
      var id = (a[0] || "").toLowerCase().replace(/^#/, "");
      var map = { profile: "profile", work: "work", projects: "work", lab: "lab", capabilities: "capabilities", decisions: "decisions", experience: "experience", stack: "stack", practice: "practice", contact: "contact" };
      if (map[id] && goto(map[id])) print("→ #" + map[id], "t-dim");
      else print("goto: no section '" + esc(id) + "' — try work, lab, decisions, experience, stack, contact", "t-err");
    },
    ls: function () { print("about.txt  projects/  decisions/  stack.json  cv.pdf  contact.vcf"); },
    cat: function (a) {
      var f = (a[0] || "").toLowerCase();
      if (f === "about.txt") cmds.whoami(); else if (f === "stack.json") cmds.stack([]); else if (f === "contact.vcf") cmds.contact();
      else print("cat: " + esc(f || "") + ": no such file", "t-err");
    },
    uptime: function () {
      var s = Math.floor((Date.now() - t0) / 1000);
      print("up " + s + "s on this page · nearly 8 years in production engineering · load average: 12 engineers");
    },
    ping: function () { print(["PING santhosh (coimbatore.in)", "64 bytes: icmp_seq=1 time=1 email away", "Type <b>contact</b>."]); },
    date: function () { print(new Date().toString()); },
    echo: function (a) { print(esc(a.join(" "))); },
    sudo: function (a) {
      var j = a.join(" ").toLowerCase();
      if (/hire/.test(j)) print(["[sudo] permission granted.", "Opening a channel to Santhosh… <span class=\"t-ok\">200 OK</span>", "→ <a href=\"mailto:santhoshprakashb@gmail.com?subject=Let%27s%20talk\">santhoshprakashb@gmail.com</a>"]);
      else print("sudo: nice try. Try <b>sudo hire santhosh</b>.", "t-err");
    },
    clear: function () { out.innerHTML = ""; }
  };

  function run(line) {
    line = line.trim();
    var echo = document.createElement("p");
    echo.innerHTML = '<span class="t-p">' + PROMPT + "</span> " + esc(line);
    out.appendChild(echo);
    if (!line) { out.scrollTop = out.scrollHeight; return; }
    hist.push(line); hIdx = hist.length;
    var parts = line.split(/\s+/), name = parts.shift().toLowerCase();
    if (name === "hire" || name === "hire-santhosh") { cmds.sudo(["hire"]); return; }
    var fn = cmds[name];
    if (fn) fn(parts);
    else print("command not found: " + esc(name) + " — type <b>help</b>", "t-err");
  }

  form.hidden = false;
  form.addEventListener("submit", function (e) { e.preventDefault(); var v = input.value; input.value = ""; run(v); });
  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowUp") { if (hIdx > 0) { hIdx--; input.value = hist[hIdx]; } e.preventDefault(); }
    else if (e.key === "ArrowDown") { if (hIdx < hist.length - 1) { hIdx++; input.value = hist[hIdx]; } else { hIdx = hist.length; input.value = ""; } e.preventDefault(); }
    else if (e.key === "Tab") {
      var v = input.value.trim().toLowerCase();
      if (!v) return;
      var m = Object.keys(cmds).filter(function (k) { return k.indexOf(v) === 0; });
      if (m.length === 1) { input.value = m[0] + " "; e.preventDefault(); }
    }
  });
  document.getElementById("term").addEventListener("click", function (e) { if (!e.target.closest("a,button")) input.focus({ preventScroll: true }); });

  if (chipsEl) {
    chipsEl.hidden = false;
    ["whoami", "stack", "projects", "migration", "ai", "experience", "contact", "sudo hire santhosh"].forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "term-chip"; b.textContent = c;
      b.addEventListener("click", function () { run(c); });
      chipsEl.appendChild(b);
    });
  }
  print(["", "Type <b>help</b> to list commands. Tab completes, ↑ recalls."], "t-dim");
})();
