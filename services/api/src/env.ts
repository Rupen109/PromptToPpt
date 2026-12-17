import { z } from 'zod'

// local development and tests hammer the sign-up form from one address, so per-IP limits default to generous values there; production defaults are strict
const PROD = process.env['NODE_ENV'] === 'production'

const emptyToUndefined = (v: unknown) => (v === '' ? undefined : v)
const optional = <T extends z.ZodType>(s: T) => z.preprocess(emptyToUndefined, s.optional())

const shape = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().default(4000),
    API_URL: z.url(),
    WEB_URL: z.url(),
    EDITOR_URL: z.url(),
    GENERATION_DAILY_LIMIT: z.coerce.number().int().min(1).default(20),
    /** run the generation worker inside the API process (fine for 1 task; split into services/worker to scale) */
    RUN_WORKER: z.enum(['true', 'false']).default('true').transform((v) => v === 'true'),
    /** the daily trending-news item (src/news): on in production, off while developing and testing (it reads other sites' feeds) */
    NEWS_DESK: z.enum(['true', 'false']).default(PROD ? 'true' : 'false').transform((v) => v === 'true'),
    /** decks one worker process builds at the same time (each slot is one deck: mostly waiting for the AI, so many fit in one small process) */
    WORKER_SLOTS: z.coerce.number().int().min(1).max(256).default(8),
    /** how busy slots are shared between the lines (Gold, Pro, Starter): a line below its share is served first, a line with nobody waiting lends its share to the others */
    LANE_SHARES: z.string().regex(/^\d+,\d+,\d+$/, 'three whole numbers, e.g. 30,40,30').default('30,40,30'),
    /**
     * What each AI provider/model allows, per PROCESS (divide the account's quota by the number of API and worker processes): JSON keyed by "provider:model", "provider:*" or "*",
     * e.g. {"vertex:*":{"concurrency":120,"rpm":1500,"tpm":2000000}}. Empty = no fixed limit; the limiter still backs off on every 429 and recovers by itself.
     */
    AI_LIMITS: z.string().default('{}').refine((v) => { try { const o = JSON.parse(v); return typeof o === 'object' && o !== null && !Array.isArray(o) } catch { return false } }, 'must be a JSON object'),
    /** load tests only (AI_PROVIDER=mock): make the mock model as slow as a real one, with a capacity that answers 429 above it and a share of random refusals */
    MOCK_AI_LATENCY: z.enum(['off', 'realistic']).default('off'),
    MOCK_AI_CAPACITY: z.coerce.number().int().min(1).default(100000),
    MOCK_AI_REFUSE_RATE: z.coerce.number().min(0).max(1).default(0),
    /** multiplies every stand-in answer time (0.1 = ten times faster) */
    MOCK_AI_SCALE: z.coerce.number().min(0.001).default(1),
    /** database connections per process (a worker with many slots needs more than an API-only task) */
    DB_POOL_MAX: z.coerce.number().int().min(2).max(200).default(10),
    /** the worker answers /healthz and /metrics here (the separate worker service; 0 = off) */
    WORKER_PORT: z.coerce.number().int().min(0).default(0),
    TRUSTED_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
    COOKIE_DOMAIN: optional(z.string().regex(/^\.[a-z0-9.-]+$/i, 'must start with a dot, e.g. .slidesdone.app')),
    /** the login cookie's name prefix. QA sets its own (slidesdone-qa) so its login never mixes with production's, whose cookie also reaches *.slidesdone.app */
    COOKIE_PREFIX: z.string().regex(/^[a-z0-9-]+$/i).default('better-auth'),
    /** invite-only sign-up (QA): comma list of addresses and "@domain"s; empty = everyone (production) */
    SIGNUP_ALLOWED_EMAILS: optional(z.string()),
    DATABASE_URL: z.string().startsWith('postgres'),
    AUTH_SECRET: z.string().min(32, 'AUTH_SECRET must be at least 32 characters'),
    GOOGLE_CLIENT_ID: optional(z.string()),
    GOOGLE_CLIENT_SECRET: optional(z.string()),
    /** Microsoft sign-in (Azure app registration). Tenant "common" = work, school and personal accounts. */
    MICROSOFT_CLIENT_ID: optional(z.string()),
    MICROSOFT_CLIENT_SECRET: optional(z.string()),
    MICROSOFT_TENANT_ID: z.string().default('common'),
    /** AI Studio key (AI_PROVIDER=gemini) or Vertex AI / Agent Platform express key (AI_PROVIDER=vertex); the one used is chosen by IS_QA (see `aiKey` below) */
    GEMINI_API_KEY: optional(z.string()),
    /** the FREE keys (Google projects with no billing: Google never charges them) and the PAID key, side by side in one .env; IS_QA picks */
    GEMINI_API_KEY_QA: optional(z.string()),
    /** more free keys for local testing and QA: used in turn when the ones before them hit Google's quota (ai/gateway.ts key ring) */
    GEMINI_API_KEY_QA2: optional(z.string()),
    GEMINI_API_KEY_QA3: optional(z.string()),
    GEMINI_API_KEY_QA4: optional(z.string()),
    GEMINI_API_KEY_LOCAL: optional(z.string()),
    GEMINI_API_KEY_PAID: optional(z.string()),
    OPENROUTER_API_KEY: optional(z.string()),
    /** Ollama cloud key (AI_PROVIDER=ollama: load tests and open-model experiments). Sent as a Bearer header from the server only. */
    OLLAMA_API_KEY: optional(z.string()),
    OLLAMA_BASE_URL: z.string().url().default('https://ollama.com'),
    /** a local Ollama (http://localhost:11434) serves its own model whatever the catalogue row says, e.g. qwen2.5:7b-instruct */
    OLLAMA_MODEL_OVERRIDE: optional(z.string()),
    /** 'mock' runs the deterministic MockProvider (no key needed; used by tests and key-less dev) */
    /** which backend serves the model catalogue: gemini (AI Studio) | vertex | openrouter (production) | ollama (load tests) | mock (all, deterministic) */
    AI_PROVIDER: z.enum(['gemini', 'vertex', 'openrouter', 'ollama', 'mock']).default('gemini'),
    /**
     * THE switch between testing and the real thing (owner, 2026-11-25). true = testing: the FREE Gemini key (GEMINI_API_KEY_QA, else GEMINI_API_KEY_LOCAL, else
     * GEMINI_API_KEY) and the free tier: Google serves only some models (catalogue column free_tier) with daily caps, so only those are offered, 3.1 Pro and AI pictures
     * are off, and Flash-Lite backs up the Flash models. false (default) = the PAID key (GEMINI_API_KEY_PAID, else GEMINI_API_KEY) and every model. Production refuses true.
     */
    IS_QA: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
    /**
     * The BACKUP behind Gemini (AI_PROVIDER gemini | vertex): `openrouter` serves the SAME Gemini models through OpenRouter when Gemini refuses (credit used up, the tier's
     * limits, an outage) or is too busy. Needs OPENROUTER_API_KEY; `none` = Gemini only.
     */
    AI_BACKUP_PROVIDER: z.enum(['none', 'openrouter']).default('none'),
    /** development only: OpenRouter's address, to point the backup at a local stand-in for a switch-over test (e2e/ai-backup-switch) */
    OPENROUTER_BASE_URL: z.string().url().optional(),
    /** development only: make the MAIN provider refuse every call with this HTTP status (402 = credit used up, 429 = busy) to prove the backup takes over */
    AI_TEST_MAIN_REFUSAL: z.enum(['402', '429', '503']).optional(),
    /** Razorpay (test keys start rzp_test_). Key id is public (sent to checkout.js); the secret and webhook secret never leave the server. */
    RAZORPAY_KEY_ID: optional(z.string().regex(/^rzp_(test|live)_/, 'must look like rzp_test_… or rzp_live_…')),
    RAZORPAY_KEY_SECRET: optional(z.string().min(8)),
    RAZORPAY_WEBHOOK_SECRET: optional(z.string().min(16, 'use a long random string (openssl rand -hex 24)')),
    /** USD checkout needs international payments enabled on the Razorpay account */
    /** the secret our CDN adds to every forwarded request (X-Origin-Verify); country headers are believed only with it, so nobody can pick the cheaper regional price by calling the origin directly */
    EDGE_SHARED_SECRET: z.string().min(24).optional(),
    /** test-only: a stand-in Razorpay for black-box payment tests (ignored with live keys and in production, see billing/razorpay.ts) */
    RAZORPAY_API_BASE: z.string().url().optional(),
    /** TEST PAYMENTS: an in-process stand-in for Razorpay (no account, card or internet needed). Refused when APP_ENV=production. See billing/simulator.ts */
    PAYMENTS_SIMULATOR: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
    RAZORPAY_INTERNATIONAL: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
    /** the local IP-to-country database (DB-IP lite, src/lib/geo.ts); default data/dbip-country-lite.mmdb next to the app */
    GEOIP_DB_PATH: z.string().optional(),
    /** dev/testing: bill in this currency regardless of the visitor's country */
    /** FX used ONLY for owner revenue-vs-cost reporting (provider costs are USD, Razorpay INR test payments are paise) */
    /** Google Cloud billing export in BigQuery, `project.dataset.gcp_billing_export_v1_XXXXXX` — enables the live "Google-billed" panel (see docs/GOOGLE_CLOUD_BILLING.md) */
    GCP_BILLING_EXPORT_TABLE: optional(z.string().regex(/^[\w-]+\.[\w-]+\.[\w-]+$/)),
    /** service-account key JSON (raw or base64) with BigQuery Job User + Data Viewer on that dataset */
    GCP_SERVICE_ACCOUNT_JSON: optional(z.string()),
    /** free key from pexels.com/api — enables relevant stock pictures for generated decks (without it the tagged library is used) */
    PEXELS_API_KEY: optional(z.string().min(10)),
    /** the hourly request limit of OUR Unsplash key: 50 for a demo app, 1000 once Unsplash approves Production access. Our own guard stops a little below it. */
    UNSPLASH_HOURLY_LIMIT: z.coerce.number().int().min(10).default(50),
    /** stock searches one user may cause per hour (so one account cannot spend everyone's quota) */
    STOCK_USER_HOURLY: z.coerce.number().int().min(1).default(30),
    /** Unsplash API "Access Key" (search needs only this one; the secret key is not used). `UNPLASH_*` is accepted too — that is how the keys were first named. */
    UNSPLASH_ACCESS_KEY: optional(z.string().min(10)),
    UNPLASH_ACCESS_KEY: optional(z.string().min(10)),
    INR_PER_USD: z.coerce.number().positive().default(84),
    BILLING_FORCE_CURRENCY: optional(z.enum(['INR', 'USD'])),
    /** where generated pictures live: local disk (dev) or S3 (production; the container filesystem is ephemeral) */
    ASSET_STORAGE: z.enum(['local', 's3']).default('local'),
    ASSET_DIR: z.string().default('.data/assets'),
    ASSET_BUCKET: optional(z.string()),
    ASSET_REGION: optional(z.string()),
    /** kill switch: set false to stop all picture generation instantly (cost control) */
    IMAGES_ENABLED: z.enum(['true', 'false']).default('true').transform((v) => v === 'true'),
    /** Which background removal provider to use (media/bg-providers.ts). It only CHOOSES among providers; it cannot approve one: in production a provider that is not approved in code is refused, and nothing is approved yet (docs/BACKGROUND_REMOVAL_EVALUATION.md). */
    BACKGROUND_REMOVAL_PROVIDER: z.string().optional(),
    /** key of the Photoroom Remove Background API (the production provider); without it background removal is not offered. Start it with `sandbox_` to test (results carry a watermark). */
    PHOTOROOM_API_KEY: z.string().optional(),
    /** live-editing event bus: `memory` (one API process) or `pg` (Postgres LISTEN/NOTIFY — use whenever more than one API task runs). */
    LIVE_BUS: z.enum(['memory', 'pg']).default(PROD ? 'pg' : 'memory'),
    // ── reading pages that draw their content with script: a headless Chromium (sources/render.ts). Off unless a browser is available: set RENDER_BROWSER_PATH to the chromium binary (the production image
    //    must install one, docs/SOURCE_AWARE_EDITING.md); in development the browser Playwright already downloaded is used. `off` turns the feature off even when a browser exists.
    RENDER_BROWSER_PATH: z.string().optional(),
    RENDER_BROWSER: z.enum(['auto', 'off']).default('auto'),
    /** production: the page reader runs in ITS OWN container (sources/render-server.ts) with its own memory limit, so a heavy page can never take the API down. The API calls it here, with the token. */
    RENDER_URL: z.string().url().optional(),
    RENDER_TOKEN: z.string().min(24).optional(),
    /** the page reader's container: Chromium's own sandbox needs privileges a container does not give; the container is the sandbox there (no capabilities, no new privileges, own network rules) */
    RENDER_SANDBOX: z.enum(['on', 'off']).default('on'),
    /** wall-clock limit for one page render, and how many may wait behind the one running */
    RENDER_TIMEOUT_MS: z.coerce.number().int().min(5_000).max(60_000).default(25_000),
    RENDER_QUEUE: z.coerce.number().int().min(0).max(10).default(3),
    // ── reading uploaded files (Word / Excel / CSV / email / PDF / PowerPoint) happens in short-lived worker threads so a heavy or hostile file cannot freeze or exhaust the API ──
    /** `worker` (default) or `inline` (same thread; for debugging only) */
    SOURCE_PARSE_MODE: z.enum(['worker', 'inline']).default('worker'),
    /** files read at the same time (each in its own worker), the waiting line behind them, the time and memory one file may use, and how many uploads may be in flight at all */
    SOURCE_PARSE_CONCURRENCY: z.coerce.number().int().min(1).max(16).default(1),
    SOURCE_PARSE_QUEUE: z.coerce.number().int().min(0).max(128).default(24),
    SOURCE_PARSE_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120_000).default(25_000),
    /** measured: the heaviest file the readers accept needs under 192 MB, so 256 leaves margin; one worker reading the heaviest allowed file peaks near 400 MB (heap + the unpacked file), so memory is bounded by CONCURRENCY × ~400 MB: the default of 1 suits a 1 GB container, 2–3 suit 2 GB+ */
    SOURCE_PARSE_HEAP_MB: z.coerce.number().int().min(64).max(2048).default(256),
    /** uploads are admitted by the memory they will hold (their declared size; each is held ~3× while read: measured peak ≈ 3 × budget): at most this many MB in flight at once (default 96 = six 15 MB files), and at most this many uploads */
    SOURCE_UPLOAD_BUDGET_MB: z.coerce.number().int().min(16).max(4096).default(96),
    SOURCE_UPLOAD_INFLIGHT: z.coerce.number().int().min(1).max(256).default(32),
    // ── spend circuit breaker (USD, from the usage ledger) ──
    /** Public free tools (no login): the most they may spend in any rolling 24h, and the per-visitor daily cap. Past either, they pause; paying users are unaffected. */
    FREE_TOOLS_USD_DAY: z.coerce.number().positive().default(3),
    FREE_TOOLS_IP_DAY: z.coerce.number().int().min(1).default(20),
    /** recordings a visitor may transcribe per day in the free tool (each one costs real money) */
    /** big recordings (video to slides): where ffmpeg / ffprobe live (default: found on PATH), where uploads wait, how many jobs run at once */
    FFMPEG_PATH: optional(z.string()),
    FFPROBE_PATH: optional(z.string()),
    MEDIA_TMP_DIR: optional(z.string()),
    MEDIA_JOB_CONCURRENCY: z.coerce.number().int().min(1).max(4).default(1),
    /** the website's refresh hook (https://site/api/revalidate-content) and its shared secret: lets published posts appear at once instead of after the page cache expires */
    WEB_REVALIDATE_URL: z.string().url().optional(),
    REVALIDATE_SECRET: z.string().min(16).optional(),
    /** sitemaps one visitor may make per hour */
    FREE_SITEMAP_IP_HOUR: z.coerce.number().int().min(1).default(8),
    /** support messages one visitor may send per hour */
    SUPPORT_IP_HOUR: z.coerce.number().int().min(1).default(5),
    FREE_MEDIA_IP_DAY: z.coerce.number().int().min(0).default(3),
    /** YouTube links (Gemini watches the video): visitors without an account may convert this many a day each, and all of them together this many a day (the spend cap above still applies) */
    FREE_YOUTUBE_IP_DAY: z.coerce.number().int().min(0).default(3),
    FREE_YOUTUBE_DAY: z.coerce.number().int().min(0).default(300),
    /** pictures (a photo of notes, a whiteboard, a slide) a visitor without an account may have read by AI a day (Notes to PPT, Image to PPT); the spend cap above still applies */
    FREE_PICTURE_IP_DAY: z.coerce.number().int().min(0).default(3),
    /** pages a visitor may turn into an outline an hour (URL to PPT: each is an outbound fetch, no AI) */
    FREE_URL_IP_HOUR: z.coerce.number().int().min(1).default(20),
    /** the text AI tools (speaker notes, topic ideas, PPT summary): runs a visitor without an account may make a day, per tool (signed-in people pay with credits) */
    FREE_AI_TOOL_IP_DAY: z.coerce.number().int().min(0).default(5),
    /** YouTube links a signed-in person may convert a day (each is paid with credits) */
    YOUTUBE_USER_DAY: z.coerce.number().int().min(1).default(20),
    /** ALERT levels for the shared AI spend (all users): crossing one logs an alert, at most once an hour; nobody is refused. Set them from expected traffic. */
    AI_BUDGET_USD_HOUR: z.coerce.number().positive().default(15),
    AI_BUDGET_USD_DAY: z.coerce.number().positive().default(75),
    /** per account, rolling 24 h: stops one abuser spending the shared budget */
    AI_USER_USD_DAY: z.coerce.number().positive().default(6),
    // ── account abuse protection ──
    /** unverified emails can't sign in (so can't spend anything). Needs a mailer. Production requires it. */
    REQUIRE_EMAIL_VERIFICATION: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
    /** transactional email: verification, password reset, invitations, shared links. Set ONE of these keys (Brevo wins if both are set). */
    RESEND_API_KEY: optional(z.string().min(10)),
    BREVO_API_KEY: optional(z.string().min(10)),
    /** the logo at the top of every e-mail: a PNG on a PUBLIC address (mail apps fetch it from there). Default `${WEB_URL}/logo-lockup.png`, which only works once the website is online. */
    EMAIL_LOGO_URL: optional(z.url()),
    /** the From address on every mail, `Name <address@your-verified-domain>` or just the address */
    EMAIL_FROM: optional(z.string().min(5)),
    /** where the owner's alert e-mails go (src/alerts); empty = the address of the first admin account */
    OWNER_ALERT_EMAIL: optional(z.string().min(5)),
    /** the owner is e-mailed when the estimated Gemini credit falls below this many rupees (estimate = the last balance typed into the dashboard minus what the ledger spent since) */
    ALERT_GEMINI_MIN_INR: z.coerce.number().min(0).default(100),
    /** the owner is e-mailed when the server's disk is fuller than this many percent */
    ALERT_DISK_PCT: z.coerce.number().min(50).max(99).default(85),
    /** Cloudflare Turnstile secret: when set, sign-up (and sign-in after repeated failures) require a solved challenge */
    TURNSTILE_SECRET_KEY: optional(z.string().min(10)),
    /** extra throwaway-mail domains to refuse, comma separated */
    EXTRA_BLOCKED_EMAIL_DOMAINS: z.string().default('').transform((v) => v.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean)),
    /** only for tests / closed betas */
    ALLOW_DISPOSABLE_EMAILS: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
    AUTH_SIGNUPS_PER_IP_HOUR: z.coerce.number().int().min(1).default(PROD ? 5 : 100),
    AUTH_SIGNUPS_PER_IP_DAY: z.coerce.number().int().min(1).default(PROD ? 15 : 500),
    /** failed password attempts per email in 15 minutes before that email is locked for the rest of the window */
    AUTH_SIGNIN_FAILS_PER_EMAIL: z.coerce.number().int().min(1).default(5),
    AUTH_SIGNIN_FAILS_PER_IP: z.coerce.number().int().min(1).default(PROD ? 30 : 300),
    AUTH_RESET_PER_EMAIL_HOUR: z.coerce.number().int().min(1).default(3),
    AUTH_RESET_PER_IP_HOUR: z.coerce.number().int().min(1).default(PROD ? 10 : 100),
    /** label stored on every ledger row: development | staging | production */
    APP_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  })
const schema = shape
  .refine((e) => !!e.GOOGLE_CLIENT_ID === !!e.GOOGLE_CLIENT_SECRET, {
    message: 'GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set together',
  })
  .refine((e) => !!e.MICROSOFT_CLIENT_ID === !!e.MICROSOFT_CLIENT_SECRET, { message: 'MICROSOFT_CLIENT_ID and MICROSOFT_CLIENT_SECRET must be set together' })
  .refine((e) => !e.PAYMENTS_SIMULATOR || e.APP_ENV !== 'production', { message: 'PAYMENTS_SIMULATOR makes up payments and must never be on when APP_ENV=production' })
  .refine((e) => !!e.RAZORPAY_KEY_ID === !!e.RAZORPAY_KEY_SECRET, { message: 'RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be set together' })
  .refine((e) => e.NODE_ENV !== 'production' || !e.RAZORPAY_KEY_ID || (e.RAZORPAY_KEY_ID.startsWith('rzp_live_') === (e.APP_ENV === 'production')), {
    message: 'APP_ENV=production needs rzp_live_ keys, and non-production environments must use rzp_test_ keys',
  })
  .refine((e) => e.NODE_ENV !== 'production' || !!e.EDGE_SHARED_SECRET, { message: 'production requires EDGE_SHARED_SECRET (the CDN adds it as X-Origin-Verify; without it anyone can spoof the country header and buy at the cheaper India price)' })
  .refine((e) => e.NODE_ENV !== 'production' || !e.RAZORPAY_API_BASE, { message: 'RAZORPAY_API_BASE is a test-only setting and must not be set in production' })
  .refine((e) => e.NODE_ENV !== 'production' || !e.RAZORPAY_KEY_ID || !!e.RAZORPAY_WEBHOOK_SECRET, { message: 'production Razorpay requires RAZORPAY_WEBHOOK_SECRET' })
  .refine((e) => e.ASSET_STORAGE !== 's3' || (!!e.ASSET_BUCKET && !!e.ASSET_REGION), { message: 'ASSET_STORAGE=s3 requires ASSET_BUCKET and ASSET_REGION' })
  .refine((e) => e.NODE_ENV !== 'production' || e.ASSET_STORAGE === 's3', { message: 'production requires ASSET_STORAGE=s3 (local disk is lost on every deploy)' })
  // ── production safety net: refuse to boot in a configuration that is known to be exploitable ──
  .refine((e) => e.NODE_ENV !== 'production' || !!process.env['APP_ENV'], { message: 'production must set APP_ENV explicitly (it defaults to development, which enables dev-only behaviour)' })
  .refine((e) => e.NODE_ENV !== 'production' || e.APP_ENV !== 'development', { message: 'NODE_ENV=production cannot run with APP_ENV=development' })
  .refine((e) => e.NODE_ENV !== 'production' || e.TRUSTED_PROXY_HOPS >= 1, { message: 'production runs behind a proxy: set TRUSTED_PROXY_HOPS (ALB only = 1, CloudFront + ALB = 2) or every user shares one rate-limit bucket' })
  .refine((e) => e.NODE_ENV !== 'production' || e.AI_PROVIDER !== 'mock', { message: 'AI_PROVIDER=mock must never run in production' })
  .refine((e) => e.APP_ENV !== 'production' || !e.IS_QA, { message: 'IS_QA=true (the free Gemini key) is for testing: production needs the paid key (customers would hit the free daily caps)' })
  // the old switch, replaced by IS_QA: a forgotten line that disagrees would quietly run the wrong key, so it stops the start instead
  .refine((e) => !process.env['AI_KEY_TIER'] || process.env['AI_KEY_TIER'] === (e.IS_QA ? 'free' : 'paid'), { message: 'AI_KEY_TIER is replaced by IS_QA (true = free key, false = paid key): remove AI_KEY_TIER from the .env' })
  .refine((e) => e.NODE_ENV !== 'production' || (new Set(e.AUTH_SECRET).size >= 12 && !/(ci-only|change-?me|secret|password|example|test)/i.test(e.AUTH_SECRET)), { message: 'AUTH_SECRET looks like a placeholder: generate one with `openssl rand -base64 48`' })
  .refine((e) => e.NODE_ENV !== 'production' || (e.REQUIRE_EMAIL_VERIFICATION && (!!e.RESEND_API_KEY || !!e.BREVO_API_KEY) && !!e.EMAIL_FROM), { message: 'production requires REQUIRE_EMAIL_VERIFICATION=true with RESEND_API_KEY or BREVO_API_KEY, and EMAIL_FROM (unverified accounts would be unlimited free-credit farms)' })
  .refine((e) => e.AI_PROVIDER !== 'openrouter' || !!e.OPENROUTER_API_KEY, { message: 'AI_PROVIDER=openrouter requires OPENROUTER_API_KEY' })
  .refine((e) => e.AI_BACKUP_PROVIDER !== 'openrouter' || !!e.OPENROUTER_API_KEY, { message: 'AI_BACKUP_PROVIDER=openrouter requires OPENROUTER_API_KEY' })
  .refine((e) => e.NODE_ENV !== 'production' || (!e.OPENROUTER_BASE_URL && !e.AI_TEST_MAIN_REFUSAL), { message: 'OPENROUTER_BASE_URL and AI_TEST_MAIN_REFUSAL are switch-over test settings and must never be set in production' })
  .refine((e) => e.AI_PROVIDER !== 'ollama' || !!e.OLLAMA_API_KEY || /^https?:\/\/(localhost|127\.0\.0\.1)/.test(e.OLLAMA_BASE_URL), { message: 'AI_PROVIDER=ollama requires OLLAMA_API_KEY (a local Ollama needs none)' })
  .refine((e) => e.NODE_ENV !== 'production' || e.AI_PROVIDER !== 'ollama', { message: 'AI_PROVIDER=ollama is for load tests and must never run in production' })
  .refine((e) => e.NODE_ENV !== 'production' || (e.API_URL.startsWith('https://') && !!e.COOKIE_DOMAIN), {
    message: 'production requires https URLs and COOKIE_DOMAIN',
  })

/**
 * SERVICE_ROLE=renderer: the page reader's container (sources/render-server.ts) runs a browser on pages anyone can name, so it is given ONLY its own settings (RENDER_*),
 * never the app's secrets (infra/compose/docker-compose.yml). It reads no database, keys or mail settings, so the app's required settings and production checks do not apply to it.
 */
const RENDERER = process.env['SERVICE_ROLE'] === 'renderer'
const parsed = (RENDERER ? shape.partial().safeParse(process.env) : schema.safeParse(process.env)) as ReturnType<typeof schema.safeParse>
if (!parsed.success) {
  console.error('Invalid environment configuration:\n' + z.prettifyError(parsed.error))
  process.exit(1)
}
/** the free keys, in the order they are used (the owner's order): each one takes over when the ones before it hit Google's quota */
export const FREE_KEY_ORDER = ['GEMINI_API_KEY_LOCAL', 'GEMINI_API_KEY_QA', 'GEMINI_API_KEY_QA2', 'GEMINI_API_KEY_QA3', 'GEMINI_API_KEY_QA4'] as const
type KeyEnv = { IS_QA: boolean; GEMINI_API_KEY?: string | undefined; GEMINI_API_KEY_PAID?: string | undefined } & { [K in (typeof FREE_KEY_ORDER)[number]]?: string | undefined }
/**
 * The keys and tier IS_QA picks (every AI call reads these, never the named keys).
 *  - true (local, QA): the FREE keys in FREE_KEY_ORDER, the same key once; with none of them set, GEMINI_API_KEY.
 *  - false (the live site): ONE key, the PAID one (else GEMINI_API_KEY, where the server keeps it); never a free key.
 * GEMINI_API_KEY is the first of GEMINI_KEYS. Names go to logs, values never do.
 */
export const aiKeyFor = (e: KeyEnv) => {
  const named = (name: string, key: string | undefined) => (key?.trim() ? [{ name: name.replace(/^GEMINI_API_KEY_?/, '') || 'GEMINI_API_KEY', key: key.trim() }] : [])
  const keys = e.IS_QA
    ? FREE_KEY_ORDER.flatMap((n) => named(n, e[n])).filter((k, i, all) => all.findIndex((x) => x.key === k.key) === i)
    : named('GEMINI_API_KEY_PAID', e.GEMINI_API_KEY_PAID)
  const list = keys.length ? keys : named('GEMINI_API_KEY', e.GEMINI_API_KEY)
  return { AI_KEY_TIER: e.IS_QA ? ('free' as const) : ('paid' as const), GEMINI_API_KEY: list[0]?.key, GEMINI_KEYS: list }
}
/**
 * The three places Gemini can be reached from, all read side by side (the owner's dashboard switches between them; IS_QA only decides the starting order):
 *  - free: the free keys in FREE_KEY_ORDER (Google never charges them; Google may use what is sent through them to improve its products); with none set and IS_QA, GEMINI_API_KEY (the free local key)
 *  - paid: GEMINI_API_KEY_PAID, else GEMINI_API_KEY where the server keeps it (IS_QA false)
 *  - openrouter: OPENROUTER_API_KEY
 * Key VALUES stay here, on the server: the dashboard only ever hears which sources exist and how many free keys there are.
 */
export const aiSourceKeysFor = (e: KeyEnv & { OPENROUTER_API_KEY?: string | undefined }) => {
  const named = (name: string, key: string | undefined) => (key?.trim() ? [{ name: name.replace(/^GEMINI_API_KEY_?/, '') || 'GEMINI_API_KEY', key: key.trim() }] : [])
  const free = FREE_KEY_ORDER.flatMap((n) => named(n, e[n])).filter((k, i, all) => all.findIndex((x) => x.key === k.key) === i)
  const paid = e.GEMINI_API_KEY_PAID?.trim() || (!e.IS_QA ? e.GEMINI_API_KEY?.trim() : undefined) || undefined
  return {
    free: free.length ? free : e.IS_QA ? named('GEMINI_API_KEY', e.GEMINI_API_KEY) : [],
    paid,
    openrouter: e.OPENROUTER_API_KEY?.trim() || undefined,
  }
}
export const env = { ...parsed.data, ...aiKeyFor(parsed.data), AI_SOURCE_KEYS: aiSourceKeysFor(parsed.data) }
export const isProd = env.NODE_ENV === 'production'
