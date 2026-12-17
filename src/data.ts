// ─────────────────────────────────────────────────────────────
//  All portfolio content lives here, taken from the résumé
//  (public/Santhosh_B_Technical_Lead_Resume.pdf). Edit freely.
// ─────────────────────────────────────────────────────────────
export const profile = {
  full: 'Santhosh B',
  giant: 'SANTHOSH B',
  role: ['Technical', 'Lead.'],
  headline: 'Software architecture · Multi-tenant SaaS, data migration & AI platforms',
  tagline:
    'I own architecture and system design for multi-tenant SaaS and AI-integrated platforms, and lead a 12-member engineering team. Nearly eight years of building, from intern to technical lead.',
  email: 'hello@santhoshb.com',
  phone: '+91 73733 48597',
  phoneHref: 'tel:+917373348597',
  github: 'https://github.com/santhoshprakashb-hub',
  linkedin: 'https://www.linkedin.com/in/santhosh-b-3b7562365',
  resume: 'Santhosh_B_Technical_Lead_Resume.pdf',
  location: 'Coimbatore, Tamil Nadu, India',
  languages: 'English and Tamil: read, write and speak',
  open: 'Open to Technical Lead, Architect and Forward Deployed Engineer roles in Coimbatore or Bangalore.',
}

export const about = {
  manifesto:
    'I rebuilt a legacy PHP and .NET suite as one TypeScript platform for 100 institutions, moved 30+ colleges onto it with every source row accounted for, and built the assistant that drafts changes a person approves.',
  red: ['TypeScript', '100', 'every', 'approves'],
  stats: [
    { value: 12, decimals: 0, suffix: '', label: 'Engineers I lead' },
    { value: 100, decimals: 0, suffix: '', label: 'Institutions, one platform' },
    { value: 139, decimals: 0, suffix: 'K', label: 'Students served' },
  ] as { value: number; decimals: number; suffix: string; prefix?: string; label: string }[],
}

export type Visual = 'tenants' | 'voice' | 'vms'

export const projects: {
  name: string; kind: string; desc: string; fig: string; figLabel: string
  tech: string[]; link: string; visual: Visual
}[] = [
  {
    name: 'netKampuss',
    kind: 'Multi-tenant SaaS · AI',
    desc: 'A School and College ERP rebuilt from a legacy PHP and .NET suite: Hapi on Bun, Angular 20, Flutter and sharded, tenant-isolated PostgreSQL, with a RAG assistant that changes data only after approval.',
    fig: '139,485',
    figLabel: 'students · 100 institutions',
    tech: ['TypeScript', 'PostgreSQL', 'pgvector', 'Angular 20'],
    link: 'work/netkampuss/',
    visual: 'tenants',
  },
  {
    name: 'Alphanow',
    kind: 'Conversational banking · RAG',
    desc: 'A read-only banking assistant in Python and FastAPI, over IVR and WhatsApp, grounded in a UAE bank’s own material through RAG on Weaviate.',
    fig: '10,000+',
    figLabel: 'requests in the bank pilot',
    tech: ['Python', 'FastAPI', 'Weaviate', 'Kafka'],
    link: 'work/alphanow/',
    visual: 'voice',
  },
  {
    name: 'Cloudmatiq',
    kind: 'Multi-cloud orchestration SaaS',
    desc: '128 tenants and 300,000 VMs across 284 cloud accounts, with orchestration runs across up to 10,000 VMs in parallel over AWS, NTT ECL 2.0 and VMware.',
    fig: '300,000',
    figLabel: 'VMs under orchestration',
    tech: ['Node.js', 'Angular', 'InfluxDB', 'RabbitMQ'],
    link: 'work/cloudmatiq/',
    visual: 'vms',
  },
]

/** Career chapters, oldest first. Every line comes from the résumé. */
export type Chapter = {
  id: string; years: string; from: number; role: string; org: string; place: string
  img: string; alt: string; points: string[]; projects?: { name: string; when: string; text: string }[]
}
export const chapters: Chapter[] = [
  {
    id: 'education', years: '2014 – 2018', from: 2014,
    role: 'B.E., Computer Science', org: 'Arjun College of Technology', place: 'Coimbatore, Tamil Nadu',
    img: 'chapters/education.webp', alt: 'Illustration of Santhosh B working on a laptop',
    points: ['Bachelor of Engineering in Computer Science.', 'Languages: English and Tamil, read, write and speak.'],
  },
  {
    id: 'gnts', years: 'Feb – Dec 2017', from: 2017,
    role: 'Intern & Trainee, Software Development', org: 'GNTS Technologies', place: 'Coimbatore, Tamil Nadu',
    img: 'chapters/gnts.webp', alt: 'Illustration of Santhosh B as an intern at his desk',
    points: ['Software development internship in web application development.'],
  },
  {
    id: 'aaludra', years: 'Jan 2019 – Feb 2022', from: 2019,
    role: 'Software Engineer → Senior Software Engineer', org: 'Aaludra Technologies', place: 'Coimbatore · promoted Jan 2021',
    img: 'chapters/aaludra.webp', alt: 'Illustration of Santhosh B at a desk with infrastructure dashboards',
    points: [
      'Cloudmatiq: engineered modules of a multi-tenant SaaS managing 128 tenants and 300,000 VMs across 284 cloud accounts, with runs across up to 10,000 VMs in parallel.',
      'Built secure Node.js REST APIs for deployment and business logic, with an Angular front end for infrastructure operations.',
      'Secure remote execution into Windows instances over WinRM, automating software provisioning with shell scripts.',
      'InfluxDB for asset inventory and performance; AWS APIs, NTT ECL 2.0, VMware and RabbitMQ for cross-cloud provisioning and messaging.',
      'Ran requirement meetings directly with clients and turned them into technical scope.',
    ],
    projects: [
      { name: 'atBooks', when: 'Jan 2019 – Apr 2020', text: 'MSME business suite, web and mobile: monolith to 8 microservices behind Kong API Gateway; data model and schema; Redis sessions and Angular route guards in an Nx monorepo.' },
      { name: 'Qehnelo', when: 'May – Nov 2020', text: 'Geospatial visualisation: the Vue 3 client rendering GeoServer data as interactive map layers.' },
    ],
  },
  {
    id: 'esko', years: 'Feb 2022 – Jun 2023', from: 2022,
    role: 'Senior Software Tool Engineer', org: 'TeamLease · Esko Graphics', place: 'Bangalore',
    img: 'chapters/esko.webp', alt: 'Illustration of Santhosh B coding at a dual-monitor desk',
    points: [
      'Migrated monolithic applications to Node.js microservices on PostgreSQL, delivering 14 APIs across the decomposed services.',
      'Tuned system performance across the migrated platform and its CI/CD pipelines.',
      'Delivered the Esko and SDL implementations of Cloudmatiq.',
    ],
  },
  {
    id: 'optimal10', years: 'Jun 2023 – Aug 2025', from: 2023,
    role: 'Senior Software Tool Engineer', org: 'Optimal10', place: 'United Kingdom · remote',
    img: 'chapters/optimal10.webp', alt: 'Illustration of Santhosh B working remotely on a laptop',
    points: [
      'Built Alphanow in Python and FastAPI: a read-only banking assistant over IVR and WhatsApp that handled 10,000+ requests in a UAE bank pilot, built against the bank’s sample APIs.',
      'RAG on Weaviate so answers came from the bank’s own material, not fixed decision-tree menus.',
      'Twilio for text-to-speech, speech-to-text, WhatsApp and SMS; Meta WhatsApp Business for two-way messaging.',
      'Apache Kafka as one pipeline for platform metrics and conversation events.',
      'Node.js and PostgreSQL microservices, REST APIs and data models; Vue 3 features for performance management tooling; AWS Lambda and infrastructure automation; code review across the services.',
    ],
  },
  {
    id: 'saarc', years: 'Aug 2025 – now', from: 2025,
    role: 'Technical Lead', org: 'SAARC Masts Tech', place: 'Coimbatore · on-site',
    img: 'chapters/saarc.webp', alt: 'Illustration of Santhosh B standing in front of an architecture board',
    points: [
      'Rebuilt a legacy PHP and .NET suite as a multi-tenant SaaS: TypeScript API on Hapi and Bun with Drizzle ORM, Angular 20 web, Flutter mobile, sharded PostgreSQL with per-tenant isolation, Redis on hot read paths.',
      'Lead the V1-to-V2 migration of 30+ colleges, about 15 live through overnight waves; one night moved 13 colleges, about 22,000 students and 15,600 files, with fee ledgers matching to the rupee.',
      'Every source row loaded, rejected with a reason or archived: zero unaccounted rows, idempotent re-runs, production-sized drills under a written runbook.',
      'Lead delivery of netKampuss (100 institutions, 139,485 students) and the Controller of Examination product on the same foundation.',
      'Outcome-Based Education attainment engine that runs each college’s accreditation method as configuration; a Setup Center for onboarding (45 items, 13 modules).',
      'Platform AI layer: a RAG assistant on pgvector that explains screens, reads files, streams answers, exports to PDF, Word and Excel, and changes data only after approval; R&D on a small self-hosted model fine-tuned on product data.',
      'Hardened tenant isolation and IAM; per-route p50/p95/p99 latency with Prometheus and Sentry tracing.',
      'Lead a 12-member team running agentic development: parallel AI coding agents held to pre-commit and pre-push gates and independent PR review.',
    ],
  },
]

/** Toolkit orbit (the headline tools) */
export const skills = [
  'TypeScript', 'Node.js', 'Bun', 'Hapi', 'Python', 'FastAPI', 'PostgreSQL', 'pgvector',
  'Redis', 'Angular 20', 'Flutter', 'Kafka', 'RAG', 'AWS', 'Kubernetes', 'GitHub Actions',
  'Sentry', 'Claude Code',
]

/** The full technical profile, exactly as grouped on the résumé */
export const stack: { k: string; v: string[] }[] = [
  { k: 'Architecture & leadership', v: ['System design', 'Software architecture', 'Multi-tenant SaaS', 'Centralised sharded databases', 'Per-tenant isolation', 'Microservices', 'Monolith decomposition', 'Legacy data migration & reconciliation', 'HLD & LLD documentation', 'Migration runbooks', 'Team leadership (12 engineers)', 'Code review', 'Release coordination'] },
  { k: 'Backend', v: ['TypeScript', 'Node.js', 'Bun', 'Hapi', 'Drizzle ORM', 'Zod', 'BullMQ', 'Socket.IO', 'Python', 'FastAPI', 'REST API design', 'Apache Kafka', 'Kong API Gateway', 'Logto (OIDC)'] },
  { k: 'Web & mobile', v: ['Angular 20', 'NgRx Signals', 'RxJS', 'PrimeNG', 'Tailwind CSS', 'Vue 3', 'Flutter', 'Riverpod', 'Firebase Cloud Messaging'] },
  { k: 'Data', v: ['PostgreSQL', 'Redis', 'pgvector', 'Weaviate', 'Data modelling', 'Database sharding', 'Tenant isolation', 'Query optimisation', 'Caching strategy'] },
  { k: 'AI', v: ['RAG', 'Small open-weight model fine-tuning (R&D)', 'Conversational AI', 'IVR', 'Twilio (TTS, STT)', 'WhatsApp Business', 'SMS (DLT)', 'AI report & dashboard generation', 'Multi-agent development', 'Claude Code', 'GitHub Copilot', 'Antigravity'] },
  { k: 'Cloud', v: ['AWS (S3, Lambda)', 'Docker', 'Kubernetes', 'VMware', 'Multi-cloud provisioning', 'Infisical secrets management'] },
  { k: 'Quality & observability', v: ['GitHub Actions', 'Husky pre-commit / pre-push gates', 'Biome', 'SonarQube', 'Snyk', 'Sentry', 'Prometheus (p50/p95/p99)', 'Centralised logging', 'Nx monorepo'] },
]

/** How I lead, from the résumé */
export const leadership = [
  'Own architecture and system design; write the HLD and LLD.',
  'Lead a 12-member team; code review and release coordination.',
  'Run agentic development: parallel AI coding agents held to quality gates (secrets scan, typecheck, convention rules, unit tests) and independent PR review.',
  'Write the migration runbooks and rehearse them on production-sized drills.',
  'Turn client requirement meetings into technical scope.',
]

/** the four big numbers above the ring */
export const proof = [
  { n: 300, s: 'K', label: 'VMs orchestrated' },
  { n: 30, s: '+', label: 'Colleges migrated' },
  { n: 22, s: 'K', label: 'Students moved in one night (approx.)' },
  { n: 0, s: '', label: 'Rows unaccounted' },
]

/** cards on the ring: architecture decisions, how I work, and public lab work */
export const ring: { t: string; o: string; href?: string }[] = [
  { t: 'One sharded database, isolated per tenant', o: 'Decision · netKampuss platform' },
  { t: 'pgvector here, Weaviate on Alphanow', o: 'Decision · Retrieval' },
  { t: 'The model proposes, a person commits', o: 'Decision · AI write path' },
  { t: 'Every row loaded, rejected or archived', o: 'Decision · Migration' },
  { t: 'kaveri-erp-mcp: 0 of 20 leaks', o: 'Lab · Claude over an ERP', href: 'https://github.com/santhoshprakashb-hub/kaveri-erp-mcp' },
  { t: 'kaveri-rag-evals: 0.68 → 0.96', o: 'Lab · RAG gated in CI', href: 'https://github.com/santhoshprakashb-hub/kaveri-rag-evals' },
  { t: 'Every decision gets an owner', o: 'How I work' },
  { t: 'Agents, with tighter review', o: 'How I work' },
]
