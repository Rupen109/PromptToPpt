import { boolean, check, date, index, integer, jsonb, numeric, pgTable, primaryKey, text, timestamp, uniqueIndex, type AnyPgColumn } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import type { PlanFeatures, Presentation } from '@prompttoppt/validation'

// ─── Better Auth tables (shape required by the better-auth drizzle adapter) ───

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  /** lower-cased, `+tag` stripped (and dots for gmail): the identity abuse checks use, so `a+1@gmail.com` and `a.2@googlemail.com` are the same person */
  emailCanonical: text('email_canonical').unique(),
  image: text('image'),
  /** 'user' | 'admin' | 'support' — server-controlled, never accepted from clients */
  role: text('role').notNull().default('user'),
  /** ISO-3166 alpha-2 from our edge's trusted header at signup; used for pricing + owner analytics, never for authorisation */
  country: text('country'),
  /** Where the visitor came from when they made the account: `blog-<article slug>` from a blog call-to-action's `?from=` (validated by signupSource(), never free text). Null = not from a tagged link. Owner analytics only. */
  signupSource: text('signup_source'),
  /** "Which of these best describes you?" (packages/validation persona.ts), chosen by the person on their first visit; null = not asked yet */
  persona: text('persona'),
  personaAt: timestamp('persona_at'),
  /** Edit with AI remembers this person's notes across all their decks (docs/ASSISTANT_MEMORY.md); they can turn it off in the AI panel's Memory */
  aiMemory: boolean('ai_memory').notNull().default(true),
  /** Our own or a test account (owner dashboard → Sign-ups): left out of the sign-up counts. Set by the owner there, never by the person. */
  internal: boolean('internal').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at').notNull(),
    token: text('token').notNull().unique(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [index('session_user_id_idx').on(t.userId)],
)

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at'),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [index('account_user_id_idx').on(t.userId)],
)

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

// ─── Sign-in for other apps (Claude, ChatGPT): src/connector ─────────────────
// Better Auth's OAuth provider owns these rows (names and fields are the library's, @better-auth/oauth-provider 1.7). Tokens are stored hashed.

/** the keys access tokens are signed with; the private half is encrypted with AUTH_SECRET */
export const jwks = pgTable('jwks', {
  id: text('id').primaryKey(),
  publicKey: text('public_key').notNull(),
  privateKey: text('private_key').notNull(),
  createdAt: timestamp('created_at').notNull(),
  expiresAt: timestamp('expires_at'),
  alg: text('alg'),
  crv: text('crv'),
})

/** an app that may ask people for permission; for Claude and ChatGPT the id is the address of the app's own description, and the row is a copy of it */
export const oauthClient = pgTable('oauth_client', {
  id: text('id').primaryKey(),
  clientId: text('client_id').notNull().unique(),
  clientSecret: text('client_secret'),
  clientDiscoveryId: text('client_discovery_id'),
  disabled: boolean('disabled').default(false),
  skipConsent: boolean('skip_consent'),
  enableEndSession: boolean('enable_end_session'),
  subjectType: text('subject_type'),
  scopes: text('scopes').array(),
  clientCredentialsScopes: text('client_credentials_scopes').array().default([]),
  userId: text('user_id').references(() => user.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at'),
  updatedAt: timestamp('updated_at'),
  name: text('name'),
  uri: text('uri'),
  icon: text('icon'),
  contacts: text('contacts').array(),
  tos: text('tos'),
  policy: text('policy'),
  softwareId: text('software_id'),
  softwareVersion: text('software_version'),
  softwareStatement: text('software_statement'),
  redirectUris: text('redirect_uris').array().notNull(),
  postLogoutRedirectUris: text('post_logout_redirect_uris').array(),
  backchannelLogoutUri: text('backchannel_logout_uri'),
  backchannelLogoutSessionRequired: boolean('backchannel_logout_session_required'),
  tokenEndpointAuthMethod: text('token_endpoint_auth_method'),
  applicationType: text('application_type'),
  jwks: text('jwks'),
  jwksUri: text('jwks_uri'),
  grantTypes: text('grant_types').array(),
  responseTypes: text('response_types').array(),
  requirePKCE: boolean('require_pkce'),
  dpopBoundAccessTokens: boolean('dpop_bound_access_tokens').default(false),
  referenceId: text('reference_id'),
  metadata: jsonb('metadata'),
}, (t) => [index('oauth_client_user_id_idx').on(t.userId)])

/** what a token can be used for: one row, our /mcp address */
export const oauthResource = pgTable('oauth_resource', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull().unique(),
  name: text('name').notNull(),
  accessTokenTtl: integer('access_token_ttl'),
  refreshTokenTtl: integer('refresh_token_ttl'),
  signingAlgorithm: text('signing_algorithm'),
  signingKeyId: text('signing_key_id'),
  allowedScopes: text('allowed_scopes').array(),
  customClaims: jsonb('custom_claims'),
  dpopBoundAccessTokensRequired: boolean('dpop_bound_access_tokens_required').default(false),
  disabled: boolean('disabled').default(false),
  createdAt: timestamp('created_at'),
  updatedAt: timestamp('updated_at'),
  policyVersion: integer('policy_version').default(1),
  metadata: jsonb('metadata'),
})

export const oauthClientResource = pgTable('oauth_client_resource', {
  id: text('id').primaryKey(),
  clientId: text('client_id').notNull().references(() => oauthClient.clientId, { onDelete: 'cascade' }),
  resourceId: text('resource_id').notNull().references(() => oauthResource.identifier, { onDelete: 'cascade' }),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at'),
}, (t) => [uniqueIndex('oauth_client_resource_uq').on(t.clientId, t.resourceId), index('oauth_client_resource_resource_idx').on(t.resourceId)])

export const oauthRefreshToken = pgTable('oauth_refresh_token', {
  id: text('id').primaryKey(),
  token: text('token').notNull().unique(),
  clientId: text('client_id').notNull().references(() => oauthClient.clientId, { onDelete: 'cascade' }),
  sessionId: text('session_id').references(() => session.id, { onDelete: 'set null' }),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  referenceId: text('reference_id'),
  authorizationCodeId: text('authorization_code_id'),
  resources: text('resources').array(),
  requestedUserInfoClaims: text('requested_user_info_claims').array(),
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at'),
  revoked: timestamp('revoked'),
  rotatedAt: timestamp('rotated_at'),
  rotationReplayResponse: text('rotation_replay_response'),
  rotationReplayExpiresAt: timestamp('rotation_replay_expires_at'),
  authTime: timestamp('auth_time'),
  confirmation: jsonb('confirmation'),
  scopes: text('scopes').array().notNull(),
}, (t) => [index('oauth_refresh_token_client_idx').on(t.clientId), index('oauth_refresh_token_session_idx').on(t.sessionId), index('oauth_refresh_token_user_idx').on(t.userId), index('oauth_refresh_token_code_idx').on(t.authorizationCodeId)])

export const oauthAccessToken = pgTable('oauth_access_token', {
  id: text('id').primaryKey(),
  token: text('token').unique(),
  clientId: text('client_id').notNull().references(() => oauthClient.clientId, { onDelete: 'cascade' }),
  sessionId: text('session_id').references(() => session.id, { onDelete: 'set null' }),
  userId: text('user_id').references(() => user.id, { onDelete: 'cascade' }),
  referenceId: text('reference_id'),
  authorizationCodeId: text('authorization_code_id'),
  resources: text('resources').array(),
  requestedUserInfoClaims: text('requested_user_info_claims').array(),
  refreshId: text('refresh_id').references(() => oauthRefreshToken.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at'),
  revoked: timestamp('revoked'),
  confirmation: jsonb('confirmation'),
  scopes: text('scopes').array().notNull(),
}, (t) => [index('oauth_access_token_client_idx').on(t.clientId), index('oauth_access_token_session_idx').on(t.sessionId), index('oauth_access_token_user_idx').on(t.userId), index('oauth_access_token_code_idx').on(t.authorizationCodeId), index('oauth_access_token_refresh_idx').on(t.refreshId)])

/** "Allow": one person said yes to one app. Every /mcp call checks this row, so removing it disconnects the app at once (src/connector/access.ts) */
export const oauthConsent = pgTable('oauth_consent', {
  id: text('id').primaryKey(),
  clientId: text('client_id').notNull().references(() => oauthClient.clientId, { onDelete: 'cascade' }),
  userId: text('user_id').references(() => user.id, { onDelete: 'cascade' }),
  referenceId: text('reference_id'),
  resources: text('resources').array(),
  requestedUserInfoClaims: text('requested_user_info_claims').array(),
  scopes: text('scopes').array().notNull(),
  createdAt: timestamp('created_at'),
  updatedAt: timestamp('updated_at'),
}, (t) => [index('oauth_consent_client_idx').on(t.clientId), index('oauth_consent_user_idx').on(t.userId)])

export const oauthClientAssertion = pgTable('oauth_client_assertion', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at').notNull(),
})

// ─── Prompt drafts: landing-page prompt → editor handoff ──────────────────────
// The landing page cannot safely put a prompt in a URL (length, logs, referrers,
// analytics). It stores it here, gets an unguessable id, and redirects with that id.
// The editor claims it after login. Single-use, short-lived, owned once claimed.

export const promptDraft = pgTable(
  'prompt_draft',
  {
    id: text('id').primaryKey(),
    prompt: text('prompt').notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    claimedByUserId: text('claimed_by_user_id').references(() => user.id, { onDelete: 'cascade' }),
    claimedAt: timestamp('claimed_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('prompt_draft_expires_idx').on(t.expiresAt)],
)

/**
 * How often each free tool is used (2026-12-21): one row per tool, day and step, with a count. Anonymous by design: no user, no IP, no cookie, no file, no text.
 * `step` = `run` (the tool produced its result) or `use` (the visitor took it: downloaded, copied, carried into the editor). Tool names come from
 * packages/validation/src/free-tool-runs.ts. The owner reads it in Product → Presentations → Free tools, to decide which tools deserve more work.
 */
export const freeToolRun = pgTable(
  'free_tool_run',
  {
    tool: text('tool').notNull(),
    day: date('day').notNull(),
    step: text('step').notNull(),
    n: integer('n').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.tool, t.day, t.step] }), index('free_tool_run_day_idx').on(t.day)],
)

/**
 * How often connected apps (Claude, ChatGPT) use each tool: one row per app, tool, day and result, with a count. No person and no words are in it: the owner sees what is used
 * and what fails (Product → Presentations → Connected apps). `app` = the host of the app's own address, e.g. claude.ai.
 */
export const connectorUse = pgTable(
  'connector_use',
  {
    app: text('app').notNull(),
    tool: text('tool').notNull(),
    day: date('day').notNull(),
    result: text('result').notNull(),
    n: integer('n').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.app, t.tool, t.day, t.result] }), index('connector_use_day_idx').on(t.day)],
)

/**
 * Reference material a visitor attaches on the landing page BEFORE logging in: files are parsed (and links fetched, SSRF-guarded)
 * at upload so mistakes show up immediately; only the extracted text is kept. It becomes a real private `source_document` for the
 * user when they claim the draft after login. Short-lived and purged on expiry.
 */
export const draftAttachment = pgTable(
  'draft_attachment',
  {
    id: text('id').primaryKey(),
    kind: text('kind').notNull(), // pdf | pptx | text | url
    title: text('title').notNull(),
    url: text('url'),
    parts: jsonb('parts').$type<{ locator: string | null; text: string }[]>().notNull(),
    /** the tables found in it (sources/tables.ts), carried over to the real source when the visitor signs up */
    tables: jsonb('tables').$type<{ locator: string; title: string; header: string[]; rows: string[][] }[]>(),
    chars: integer('chars').notNull(),
    draftId: text('draft_id').references(() => promptDraft.id, { onDelete: 'cascade' }),
    sourceId: text('source_id'),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('draft_attachment_draft_idx').on(t.draftId), index('draft_attachment_expires_idx').on(t.expiresAt)],
)

// ─── Presentations ────────────────────────────────────────────────────────────
// The document (slides/elements/theme) is canonical JSON in presentation_version.document.
// Every save creates a new version row → version recovery + autosave history (spec §9).

/** A named folder for presentations (Pro+). Deleting a project never deletes its decks — they become unassigned. */
export const project = pgTable(
  'project',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (t) => [index('project_user_idx').on(t.userId, t.createdAt)],
)

export const presentation = pgTable(
  'presentation',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    aspectRatio: text('aspect_ratio').notNull().default('16:9'),
    projectId: text('project_id').references(() => project.id, { onDelete: 'set null' }),
    latestVersion: integer('latest_version').notNull().default(0),
    /** optimistic-concurrency token: +1 on every save. A save must present the revision it was based on (409 otherwise) */
    revision: integer('revision').notNull().default(1),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (t) => [index('presentation_user_idx').on(t.userId, t.updatedAt)],
)

export const presentationVersion = pgTable(
  'presentation_version',
  {
    id: text('id').primaryKey(),
    presentationId: text('presentation_id').notNull().references(() => presentation.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    document: jsonb('document').$type<Presentation>().notNull(),
    createdBy: text('created_by').notNull(), // 'generation' | 'user' | 'restore' | 'app' (a connected app: decks/save.ts) | 'ai_edit'
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('presentation_version_uq').on(t.presentationId, t.version)],
)

// ─── Generation jobs (async pipeline, spec §7) ────────────────────────────────

export const JOB_STATUSES = ['queued', 'analyzing', 'outlining', 'generating', 'rendering', 'validating', 'completed', 'failed', 'cancelled'] as const
export type JobStatus = (typeof JOB_STATUSES)[number]

export const generationJob = pgTable(
  'generation_job',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    presentationId: text('presentation_id').references(() => presentation.id, { onDelete: 'set null' }),
    status: text('status').$type<JobStatus>().notNull().default('queued'),
    progress: integer('progress').notNull().default(0),
    prompt: text('prompt').notNull(),
    /** analysis + chosen direction + slide count + theme etc. — validated before insert */
    options: jsonb('options').$type<Record<string, unknown>>().notNull(),
    /** stage outputs (analysis, outline, slide contents) saved as we go: a retry resumes instead of re-paying for AI */
    checkpoint: jsonb('checkpoint').$type<Record<string, unknown>>().notNull().default({}),
    /** the deck exactly as generation last wrote it into the live presentation: the common ancestor for merging with whatever the person changed meanwhile */
    shown: jsonb('shown').$type<Record<string, unknown>>(),
    /** client-supplied; (user, key) is unique so a retried request cannot create a second deck or double-bill */
    idempotencyKey: text('idempotency_key').notNull(),
    attempts: integer('attempts').notNull().default(0),
    /** which line the job waits in: 0 = Gold (ultra), 1 = Pro (fast), 2 = Starter. Set from the plan when the job is created; the worker shares its slots between lanes by weight */
    lane: integer('lane').notNull().default(1),
    error: text('error'),
    runAfter: timestamp('run_after').notNull().defaultNow(),
    lockedUntil: timestamp('locked_until'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('generation_job_idem_uq').on(t.userId, t.idempotencyKey),
    index('generation_job_queue_idx').on(t.status, t.runAfter),
    // the claim query: the oldest runnable job of one lane; finished jobs are not in the index
    index('generation_job_lane_idx').on(t.lane, t.createdAt).where(sql`status not in ('completed', 'failed', 'cancelled')`),
  ],
)

// ─── AI usage ledger — IMMUTABLE (trigger blocks UPDATE/DELETE; see migration) ─────

export const modelPricingSnapshot = pgTable(
  'model_pricing_snapshot',
  {
    id: text('id').primaryKey(),
    provider: text('provider').notNull(),
    model: text('model').notNull(),
    inputPerMTokUsd: numeric('input_per_mtok_usd', { precision: 14, scale: 6 }).notNull(),
    outputPerMTokUsd: numeric('output_per_mtok_usd', { precision: 14, scale: 6 }).notNull(),
    cachedInputPerMTokUsd: numeric('cached_input_per_mtok_usd', { precision: 14, scale: 6 }),
    perImageUsd: numeric('per_image_usd', { precision: 14, scale: 6 }),
    sourceUrl: text('source_url').notNull(),
    capturedAt: timestamp('captured_at').notNull().defaultNow(),
  },
  (t) => [index('pricing_lookup_idx').on(t.provider, t.model, t.capturedAt)],
)

/**
 * The model catalogue (DB-driven, spec §13): which models exist, who may use them (access tier), what they cost,
 * and where they run. Local dev serves Vertex/Gemini rows; production serves OpenRouter rows — same code path.
 * Editing a row (price, tier, enabled) takes effect within ~30s without a deploy.
 */
export const modelCatalog = pgTable(
  'model_catalog',
  {
    /** stable id users and jobs refer to: "<provider>:<modelId>" */
    id: text('id').primaryKey(),
    provider: text('provider').notNull(), // vertex | gemini | openrouter
    modelId: text('model_id').notNull(), // the provider's own id, e.g. anthropic/claude-sonnet-4.6
    displayName: text('display_name').notNull(),
    vendor: text('vendor').notNull(), // Anthropic | Google | Z.ai …
    description: text('description').notNull().default(''),
    accessTier: text('access_tier').notNull(), // starter | premium | frontier
    kind: text('kind').notNull().default('text'), // text | image
    contextWindow: integer('context_window').notNull().default(128000),
    inputPerMTokUsd: numeric('input_per_mtok_usd', { precision: 14, scale: 6 }).notNull(),
    outputPerMTokUsd: numeric('output_per_mtok_usd', { precision: 14, scale: 6 }).notNull(),
    cachedInputPerMTokUsd: numeric('cached_input_per_mtok_usd', { precision: 14, scale: 6 }),
    perImageUsd: numeric('per_image_usd', { precision: 14, scale: 6 }),
    pricingSourceUrl: text('pricing_source_url').notNull(),
    pricingVerifiedOn: text('pricing_verified_on').notNull(),
    pricingNote: text('pricing_note'),
    enabled: boolean('enabled').notNull().default(true),
    /** development | staging | production */
    environments: text('environments').array().notNull(),
    /** position in the internal "fast" (analysis/directions) / "quality" chains; null = not part of it */
    routeFast: integer('route_fast'),
    routeQuality: integer('route_quality'),
    /** the least hidden thinking this model accepts (Gemini 3.1 Pro refuses 0: "only works in thinking mode"); null = it can think 0, our default */
    minThinkingBudget: integer('min_thinking_budget'),
    /** Google serves this model on a FREE-tier key (a project with no billing: local dev and QA, AI_KEY_TIER=free); only these are offered there */
    freeTier: boolean('free_tier').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(100),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('model_catalog_provider_model_uq').on(t.provider, t.modelId)],
)

export const aiUsageEvent = pgTable(
  'ai_usage_event',
  {
    id: text('id').primaryKey(),
    /** deliberately NOT a foreign key: the ledger must outlive users (audit/invoices) and a SET NULL cascade would be an UPDATE */
    userId: text('user_id'),
    presentationId: text('presentation_id'),
    jobId: text('job_id'),
    /** the assistant request the call was part of (the editor's request id): its calls put together and timed */
    requestId: text('request_id'),
    provider: text('provider').notNull(),
    model: text('model').notNull(),
    modelVersion: text('model_version'),
    requestType: text('request_type').notNull(),
    inputTokens: integer('input_tokens').notNull().default(0),
    cachedTokens: integer('cached_tokens').notNull().default(0),
    outputTokens: integer('output_tokens').notNull().default(0),
    reasoningTokens: integer('reasoning_tokens').notNull().default(0),
    imageCount: integer('image_count').notNull().default(0),
    latencyMs: integer('latency_ms').notNull(),
    status: text('status').$type<'success' | 'error'>().notNull(),
    errorCode: text('error_code'),
    /** why a failed attempt failed (first 300 characters of the validation paths / provider message; never the prompt or the answer) */
    errorDetail: text('error_detail'),
    /** USD computed by us from the pricing snapshot (auditable against the provider invoice) */
    providerCostUsd: numeric('provider_cost_usd', { precision: 14, scale: 8 }).notNull().default('0'),
    /** what the provider itself said it charged (OpenRouter reports this); kept beside our computed cost for reconciliation */
    providerReportedCostUsd: numeric('provider_reported_cost_usd', { precision: 14, scale: 8 }),
    pricingSnapshotId: text('pricing_snapshot_id').references(() => modelPricingSnapshot.id),
    /** credits charged to the user — filled by billing in Phase 5 (provider cost ≠ customer credit cost) */
    creditCost: numeric('credit_cost', { precision: 14, scale: 4 }).notNull().default('0'),
    environment: text('environment').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [
    index('ai_usage_created_idx').on(t.createdAt),
    index('ai_usage_user_idx').on(t.userId, t.createdAt),
    index('ai_usage_job_idx').on(t.jobId),
    index('ai_usage_request_idx').on(t.requestId),
  ],
)

// ─── Sources (spec §6): extracted text + citation-sized chunks ────────────────

export const sourceDocument = pgTable(
  'source_document',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    type: text('type').notNull(), // pdf | url | text …
    title: text('title').notNull(),
    url: text('url'),
    status: text('status').notNull().default('ready'), // ready | failed
    error: text('error'),
    /** how its tables were read (source_table): 0 = before tables were kept (rebuilt from the text on first use where the text allows: sheets, Word tables, pictures), 1 = by the file's reader */
    tablesVersion: integer('tables_version').notNull().default(0),
    /** how much of the file was read: pages in the file and pages that gave text (null = not a paged file or unknown), and whether the text was cut at the size limit. Drives "partly read" in the sources panel. */
    pagesTotal: integer('pages_total'),
    pagesRead: integer('pages_read'),
    truncated: boolean('truncated').notNull().default(false),
    /**
     * VERSIONS (docs/SOURCE_AWARE_EDITING.md). A replaced file or a page fetched again is a NEW row of the same family (`rootId` = the first version's id, `version` counts up, `previousId` is the
     * one it replaces); a row is never changed afterwards, so what a deck was made from is always still there. A deck cites one row (the version it used) until the person moves it to a newer one.
     */
    version: integer('version').notNull().default(1),
    rootId: text('root_id'),
    previousId: text('previous_id'),
    /** a fingerprint of the normalised text and tables: the same content fetched again is not a new version */
    contentHash: text('content_hash'),
    /** sha256 of the uploaded FILE's bytes (uploads only): the same file sent again (a retry after a lost answer, or added twice) gets this row back instead of a second copy and a second charge */
    fileHash: text('file_hash'),
    /** how many pieces the file had when read (a PowerPoint: the slides with text), returned again when the upload is reused */
    parts: integer('parts'),
    /** when the content was read (a web page: the moment it was fetched) */
    retrievedAt: timestamp('retrieved_at'),
    /** last time the assistant or a person used it, and last time a page was fetched again to look for changes */
    lastAccessedAt: timestamp('last_accessed_at'),
    lastCheckedAt: timestamp('last_checked_at'),
    /** what changed from the previous version, counted when the version was made: { added, modified, removed, tablesAdded, tablesRemoved, tablesChanged } */
    /** how the content was read: 'static' (the page as fetched, or a file) or 'browser' (a page that ran its script in a headless browser: sources/render.ts) */
    readMode: text('read_mode').notNull().default('static'),
    /** a picture only: what the picture reader saw in it (photo, document, table, chart, screenshot…; sources/image-read.ts). Decides what an attached picture is for when the person's words do not say (attachments/roles.ts): a photo is shown on the slides, a picture of text is read. Null = not a picture, or added before 2026-12-13 */
    pictureKind: text('picture_kind'),
    /** a picture of a slide read once as a DESIGN PLAN (layout only) for "copy this design" (assistant/design-read.ts): kept so the same picture is never read twice */
    designPlan: jsonb('design_plan'),
    /** what could NOT be read, in plain sentences (a canvas chart that exposes no data, requests refused, the time limit): shown to the person and told to the assistant */
    limitations: jsonb('limitations').$type<string[]>(),
    changeSummary: jsonb('change_summary').$type<{ added: number; modified: number; removed: number; tablesAdded: number; tablesRemoved: number; tablesChanged: number }>(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('source_user_idx').on(t.userId), index('source_root_idx').on(t.rootId), uniqueIndex('source_file_hash_uq').on(t.userId, t.fileHash)],
)

/** One long extraction part at a time per deck, across API servers (capabilities/extract-all.ts). A row is taken for the length of a part; a row older than two minutes is a crashed holder and is taken over. */
export const extractionLock = pgTable('extraction_lock', {
  presentationId: text('presentation_id').primaryKey(),
  lockedAt: timestamp('locked_at').notNull().defaultNow(),
})

export const sourceChunk = pgTable(
  'source_chunk',
  {
    id: text('id').primaryKey(),
    sourceId: text('source_id').notNull().references(() => sourceDocument.id, { onDelete: 'cascade' }),
    ordinal: integer('ordinal').notNull(),
    /** "p. 4", "section: Pricing", … for citations */
    locator: text('locator'),
    text: text('text').notNull(),
  },
  (t) => [index('source_chunk_idx').on(t.sourceId, t.ordinal)],
)

/**
 * The tables found in a source, kept as rows and columns (docs/AI_DATA_VISUALS.md, stage D2): a sheet's blocks, Word tables, PowerPoint tables and the figures of its native
 * charts, web-page tables, tables read off a picture. Cells are the source's own text; `columns` says what each holds (figures with a unit, dates, words: validation figures.ts).
 */
export const sourceTable = pgTable(
  'source_table',
  {
    id: text('id').primaryKey(),
    sourceId: text('source_id').notNull().references(() => sourceDocument.id, { onDelete: 'cascade' }),
    ordinal: integer('ordinal').notNull(),
    /** where a person finds it: "Sales (rows 1–41)", "slide 4 (chart)", "table 2" */
    locator: text('locator').notNull(),
    title: text('title').notNull(),
    header: jsonb('header').$type<string[]>().notNull(),
    rows: jsonb('rows').$type<string[][]>().notNull(),
    columns: jsonb('columns').$type<{ name: string; kind: 'text' | 'number' | 'date'; unit?: string | undefined }[]>().notNull(),
    /** how it was read: `file` = from the file's own structure; `text` = rebuilt from the kept text (older sources); `picture` = written out by the picture reader */
    origin: text('origin').notNull().default('file'),
  },
  (t) => [index('source_table_idx').on(t.sourceId, t.ordinal)],
)

// ─── Plans, subscriptions, credits (spec §15) — configuration lives in the DB, not in code ─────────

export const plan = pgTable('plan', {
  id: text('id').primaryKey(), // 'starter' | 'pro' | 'gold' | 'premium'
  name: text('name').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  monthlyCredits: integer('monthly_credits').notNull(),
  maxSlides: integer('max_slides').notNull(),
  /** null = unlimited */
  maxPresentationsPerMonth: integer('max_presentations_per_month'),
  maxImagesPerPresentation: integer('max_images_per_presentation').notNull().default(0),
  maxImagesPerMonth: integer('max_images_per_month').notNull().default(0),
  features: jsonb('features').$type<PlanFeatures>().notNull(),
  isActive: boolean('is_active').notNull().default(true),
})

export const planPrice = pgTable(
  'plan_price',
  {
    id: text('id').primaryKey(),
    planId: text('plan_id').notNull().references(() => plan.id, { onDelete: 'cascade' }),
    currency: text('currency').notNull(), // INR | USD
    interval: text('interval').notNull(), // month | year
    /** minor units: cents / paise */
    amountMinor: integer('amount_minor').notNull(),
    /** id of the price at the payment provider (Razorpay plan / Stripe price) — set in the billing phase */
    providerPriceId: text('provider_price_id'),
    /** the amount (minor units) the provider plan above was created for: a price edited afterwards must get a NEW provider plan, or people would be charged the old amount */
    providerAmountMinor: integer('provider_amount_minor'),
    isActive: boolean('is_active').notNull().default(true),
  },
  (t) => [uniqueIndex('plan_price_uq').on(t.planId, t.currency, t.interval)],
)

/** No row = Starter. One live subscription per user. */
export const subscription = pgTable(
  'subscription',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    planId: text('plan_id').notNull().references(() => plan.id),
    status: text('status').notNull(), // active | trialing | past_due | cancelled | incomplete
    currency: text('currency').notNull(),
    interval: text('interval').notNull(),
    currentPeriodStart: timestamp('current_period_start').notNull(),
    currentPeriodEnd: timestamp('current_period_end').notNull(),
    cancelAtPeriodEnd: boolean('cancel_at_period_end').notNull().default(false),
    provider: text('provider').notNull().default('manual'), // manual | razorpay | stripe
    providerRef: text('provider_ref'),
    /** "<providerRef>:<period end ISO>" of the last "your plan ends soon" e-mail for a cancelled subscription: one reminder per ending, however often the job runs */
    endReminderFor: text('end_reminder_for'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('subscription_user_uq').on(t.userId)],
)

/**
 * Credits still owed from a plan that was UPGRADED before its paid time ended (owner 2026-12-18: no refunds on an upgrade; what was paid for and not used moves to the
 * new plan). A yearly plan, a granted plan or a plan paid once for several months still has whole months ahead: each of those months' credits arrives on the day the
 * old plan would have given them, into the bought pot (they never expire). `sourceRef` is the replaced plan's provider ref, so a refund of THAT plan's payment can
 * cancel what is still pending (billing/plan-change.ts).
 */
export const creditSchedule = pgTable(
  'credit_schedule',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    sourceRef: text('source_ref').notNull(),
    /** the month of the old plan this is (1 = the first whole month after the upgrade) */
    seq: integer('seq').notNull(),
    planId: text('plan_id').notNull(),
    credits: integer('credits').notNull(),
    dueAt: timestamp('due_at').notNull(),
    /** pending | granted | cancelled */
    status: text('status').notNull().default('pending'),
    grantedAt: timestamp('granted_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('credit_schedule_uq').on(t.userId, t.sourceRef, t.seq), index('credit_schedule_due_idx').on(t.userId, t.status, t.dueAt), check('credit_schedule_positive', sql`${t.credits} > 0`)],
)

/**
 * A paid plan bought ONCE for a month or a year, with no automatic renewal (billing/once.ts). Sold where recurring payments are not possible: customers paying in
 * US dollars pay through PayPal on Razorpay, and PayPal cannot be charged again automatically. While it runs, the person's `subscription` row is provider
 * 'razorpay_once' with the end date this row (and any later extension) paid for; every plan gate already reads that row.
 */
export const planPurchase = pgTable(
  'plan_purchase',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    planId: text('plan_id').notNull(),
    /** month | year: how much time this payment buys */
    interval: text('interval').notNull(),
    amountMinor: integer('amount_minor').notNull(),
    currency: text('currency').notNull(),
    provider: text('provider').notNull(),
    /** the provider's one-off order; unique, so one order can only ever be applied once */
    providerOrderId: text('provider_order_id').notNull(),
    providerPaymentId: text('provider_payment_id'),
    /** created | paid | refunded | disputed */
    status: text('status').notNull().default('created'),
    /** the time this payment paid for (set when it is paid: from now, or from the end of the plan it extends) */
    coversFrom: timestamp('covers_from'),
    coversTo: timestamp('covers_to'),
    /** when the "your plan ends soon" e-mail went out for the time this purchase ends */
    reminderSentAt: timestamp('reminder_sent_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    paidAt: timestamp('paid_at'),
  },
  (t) => [uniqueIndex('plan_purchase_order_uq').on(t.provider, t.providerOrderId), index('plan_purchase_user_idx').on(t.userId, t.createdAt)],
)

/**
 * The payment session most recently opened for a person and exact terms. Clicking "Upgrade" again within the window hands back the same
 * provider subscription instead of creating another one, so a double click (or a script) cannot pile up provider subscriptions.
 */
export const checkoutAttempt = pgTable(
  'checkout_attempt',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    planId: text('plan_id').notNull(),
    interval: text('interval').notNull(),
    currency: text('currency').notNull(),
    providerRef: text('provider_ref').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('checkout_attempt_terms_uq').on(t.userId, t.planId, t.interval, t.currency)],
)

/**
 * "Video to slides" for big recordings (up to 200 MB / 90 minutes): the browser sends the file in 8 MB parts, a background worker pulls out the audio
 * (ffmpeg), listens to it in pieces, reads the text on still frames of the screen, and saves one timed transcript source. The uploaded file is deleted
 * when the job ends. Credits (3 per started minute) are taken when the upload is complete and its length is known, and refunded if the job fails.
 */
export const mediaJob = pgTable(
  'media_job',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    filename: text('filename').notNull(),
    bytes: integer('bytes').notNull(),
    /** the browser's id for this file (name, size and date): picking the same file again continues this upload (after a dropped connection or a refresh) instead of starting over */
    clientKey: text('client_key'),
    partsTotal: integer('parts_total').notNull(),
    partsReceived: integer('parts_received').notNull().default(0),
    status: text('status').notNull().default('uploading'), // uploading | queued | processing | completed | failed
    stage: text('stage'),
    progress: integer('progress').notNull().default(0),
    durationSec: integer('duration_sec'),
    hasVideo: boolean('has_video').notNull().default(false),
    credits: integer('credits').notNull().default(0),
    title: text('title'),
    sourceId: text('source_id'),
    error: text('error'),
    attempts: integer('attempts').notNull().default(0),
    lockedUntil: timestamp('locked_until'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [index('media_job_user_idx').on(t.userId, t.createdAt), index('media_job_status_idx').on(t.status, t.updatedAt)],
)

/**
 * What real customers say about SlidesDone, shown on the website only after the owner approves it. One review per person (they can edit it, which
 * sends it back to "pending"); only people who have made at least one presentation can write one.
 */
export const review = pgTable(
  'review',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(),
    body: text('body').notNull(),
    displayName: text('display_name').notNull(),
    role: text('role'),
    status: text('status').notNull().default('pending'), // pending | approved | rejected
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('review_user_uq').on(t.userId), index('review_status_idx').on(t.status, t.createdAt), check('review_rating_range', sql`${t.rating} BETWEEN 1 AND 5`)],
)

/**
 * Money that actually moved (or failed to), written by verified payment webhooks / the verify endpoint. One row per
 * provider payment id, so replays are no-ops. Feeds the owner Sales/Margin sections; amounts are minor units (paise/cents).
 */
export const payment = pgTable(
  'payment',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    provider: text('provider').notNull(),
    providerPaymentId: text('provider_payment_id').notNull(),
    providerSubscriptionId: text('provider_subscription_id'),
    planId: text('plan_id'),
    interval: text('interval'),
    currency: text('currency').notNull(),
    amountMinor: integer('amount_minor').notNull(),
    status: text('status').notNull(), // captured | failed | refunded
    method: text('method'),
    failureReason: text('failure_reason'),
    paidAt: timestamp('paid_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('payment_provider_uq').on(t.provider, t.providerPaymentId), index('payment_user_idx').on(t.userId, t.paidAt)],
)

/** Webhook deliveries already processed (provider event id) — deliveries are at-least-once. */
export const webhookEvent = pgTable('webhook_event', {
  id: text('id').primaryKey(),
  provider: text('provider').notNull(),
  type: text('type').notNull(),
  receivedAt: timestamp('received_at').notNull().defaultNow(),
})

/**
 * One credit top-up: the customer buys their plan's credits again, at their plan's monthly price, without waiting for the renewal.
 * What is bought is decided HERE (plan + price from the database), never by the browser; the provider order is only the way it is paid for.
 */
export const creditTopUp = pgTable(
  'credit_top_up',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    /** the plan the price and the credits come from (the plan the person was on when they bought) */
    planId: text('plan_id').notNull(),
    credits: integer('credits').notNull(),
    amountMinor: integer('amount_minor').notNull(),
    currency: text('currency').notNull(),
    provider: text('provider').notNull(),
    /** the provider's one-off order; unique, so one order can only ever grant once */
    providerOrderId: text('provider_order_id').notNull(),
    providerPaymentId: text('provider_payment_id'),
    /** created | paid | refunded */
    status: text('status').notNull().default('created'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    paidAt: timestamp('paid_at'),
  },
  (t) => [uniqueIndex('credit_top_up_order_uq').on(t.provider, t.providerOrderId), index('credit_top_up_user_idx').on(t.userId, t.createdAt)],
)

/**
 * A paid plan given by the owner (no payment): to an existing account at once, or waiting for the e-mail address to sign up. While it runs, the person's
 * `subscription` row is provider 'grant' with this row's id as providerRef; the plan's credits renew every month (billing/entitlements.ts periodFor).
 * It ends by itself after `months`, or when revoked. A grant never replaces a running paid subscription.
 */
export const planGrant = pgTable(
  'plan_grant',
  {
    id: text('id').primaryKey(),
    /** lower-cased; matched on sign-up when the person has no account yet */
    email: text('email').notNull(),
    planId: text('plan_id').notNull(),
    months: integer('months').notNull(),
    note: text('note'),
    grantedBy: text('granted_by').notNull(),
    /** set when the grant is applied to an account */
    userId: text('user_id'),
    startsAt: timestamp('starts_at'),
    endsAt: timestamp('ends_at'),
    revokedAt: timestamp('revoked_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('plan_grant_email_idx').on(t.email), index('plan_grant_created_idx').on(t.createdAt)],
)

export const creditBalance = pgTable(
  'credit_balance',
  {
    userId: text('user_id').primaryKey().references(() => user.id, { onDelete: 'cascade' }),
    /** the plan's allowance for this period: reset at every new period, nothing rolls over */
    balance: integer('balance').notNull(),
    /**
     * Credits BOUGHT on top of the plan (a top-up). They are a separate pot because they are not part of any period:
     * the period reset never touches them, and they are only spent once the plan's own credits for the period are gone.
     */
    extra: integer('extra').notNull().default(0),
    /** which allowance period the last grant was for (YYYY-MM for Starter, period-start date for paid) */
    periodKey: text('period_key').notNull(),
    /**
     * the plan that period belonged to (the subscription's provider ref; null = the free plan). Unused plan credits only roll over to the next period of the SAME
     * plan (credit rollover, flag `credit_rollover`): a plan that ended, or was replaced by an upgrade, never passes its credits on through the reset.
     */
    periodRef: text('period_ref'),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  // Defence in depth: even a buggy query cannot take a balance negative.
  (t) => [check('credit_balance_non_negative', sql`${t.balance} >= 0`), check('credit_balance_extra_non_negative', sql`${t.extra} >= 0`)],
)

/** Append-only (trigger). `idempotencyKey` makes every grant/reserve/refund safe to retry. */
export const creditLedger = pgTable(
  'credit_ledger',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    delta: integer('delta').notNull(),
    /** how much of `delta` came from (or went back to) the BOUGHT pot, so a refund returns each credit to the pot it was taken from */
    extraDelta: integer('extra_delta').notNull().default(0),
    balanceAfter: integer('balance_after').notNull(),
    reason: text('reason').notNull(), // plan_grant | reserve | refund | clawback | adjustment | topup | carry (plan credits moved to the bought pot on an upgrade) | scheduled (an upgraded plan's later month)
    refType: text('ref_type'),
    refId: text('ref_id'),
    idempotencyKey: text('idempotency_key').notNull().unique(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('credit_ledger_user_idx').on(t.userId, t.createdAt)],
)

/**
 * One row per AI assistant request that promised changes to a deck (docs/AI_EDIT_HONESTY_AND_SCENARIOS.md). It holds what the answer PROMISED (`expectations`) and which credit reservations
 * paid for it, so the server can check the SAVED deck itself and settle the money by what is really there: the client's own report only triggers settlement and is never used to decide it.
 * `id` is the client's unique request id (so everything is idempotent by it).
 */
export const aiAssistRequest = pgTable(
  'ai_assist_request',
  {
    id: text('id').primaryKey(),
    /** who paid (the deck's owner) */
    userId: text('user_id').notNull(),
    presentationId: text('presentation_id').notNull(),
    status: text('status').notNull().default('reserved'), // reserved | settling | settled
    expectations: jsonb('expectations').$type<unknown[]>().notNull(),
    reservations: jsonb('reservations').$type<{ ref: string; units: number; kind: 'base' | 'more' | 'enrich' | 'external'; refType?: string; forKey?: string }[]>().notNull(),
    baseVersion: integer('base_version').notNull(),
    /** the server's own verification against the saved deck, and what was refunded */
    results: jsonb('results').$type<unknown>(),
    refundedRefs: jsonb('refunded_refs').$type<string[]>(),
    /** what the browser said happened (kept to see how often it disagrees with the server; never used for money) */
    clientReport: jsonb('client_report').$type<unknown>(),
    mismatches: integer('mismatches').notNull().default(0),
    trigger: text('trigger'), // client | sweeper
    createdAt: timestamp('created_at').notNull().defaultNow(),
    settledAt: timestamp('settled_at'),
  },
  (t) => [index('ai_assist_request_status_idx').on(t.status, t.createdAt), index('ai_assist_request_pres_idx').on(t.presentationId)],
)

/**
 * One row per AI request a person sends from the editor (today: Edit with AI), written BEFORE any credit is reserved and finished with the exact answer
 * that was sent back (docs/EDITOR_RELIABILITY.md §2.6). It makes the request recoverable and never run twice:
 *  - the same request id sent again (a retry after a dropped connection) gets the stored answer, not a second model run or charge;
 *  - after a refresh or a lost connection the editor asks for the answer by its id (GET …/ai-assist/:requestId);
 *  - a row still `running` long after any request could take means the server stopped mid-way: the sweeper refunds its credits.
 * Rows are kept for a day.
 */
export const aiOperation = pgTable(
  'ai_operation',
  {
    id: text('id').primaryKey(),
    /** who sent it (the session user; a collaborator's request is charged to the owner, but only the sender can read it back) */
    actorId: text('actor_id').notNull(),
    /** the client's request id */
    requestId: text('request_id').notNull(),
    kind: text('kind').notNull(), // assist | create | duplicate
    /** the deck it was about (create: none, the new deck is in the stored answer) */
    presentationId: text('presentation_id'),
    /** whose credits it used (the deck's owner) */
    ownerId: text('owner_id').notNull(),
    status: text('status').notNull().default('running'), // running | done
    httpStatus: integer('http_status'),
    response: jsonb('response').$type<unknown>(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    finishedAt: timestamp('finished_at'),
  },
  (t) => [uniqueIndex('ai_operation_actor_request_idx').on(t.actorId, t.requestId), index('ai_operation_status_idx').on(t.status, t.createdAt)],
)

/** Customer-facing credit price per action × model tier (spec: configurable; separate from raw provider cost). */
export const creditCost = pgTable(
  'credit_cost',
  {
    id: text('id').primaryKey(),
    action: text('action').notNull(), // generate_slide | ai_edit | image
    tier: text('tier').notNull(), // starter | premium | frontier
    credits: integer('credits').notNull(),
  },
  (t) => [uniqueIndex('credit_cost_uq').on(t.action, t.tier)],
)

/** Who did what in the owner/admin area (spec §18: audit admin actions). Append-only by convention + trigger in migration. */
export const auditLog = pgTable(
  'audit_log',
  {
    id: text('id').primaryKey(),
    actorUserId: text('actor_user_id').notNull(),
    action: text('action').notNull(), // e.g. admin.usage.summary
    meta: jsonb('meta').$type<Record<string, unknown>>().notNull().default({}),
    ip: text('ip'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('audit_log_actor_idx').on(t.actorUserId, t.createdAt)],
)

/**
 * AI-generated (and later uploaded) images. The row id is the unguessable URL token: assets are served by
 * capability URL (128+ bits) so slides render for share-link viewers and exports without an auth round trip.
 * Counts here drive the per-deck / per-month image limits, so a row exists even if the user discards the picture
 * (it still cost money).
 */
export const generatedAsset = pgTable(
  'generated_asset',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    presentationId: text('presentation_id'),
    kind: text('kind').notNull().default('image'),
    /** pending = quota slot reserved while the model runs (so parallel requests can't exceed limits); ready = stored */
    status: text('status').notNull().default('ready'),
    provider: text('provider').notNull(),
    model: text('model').notNull(),
    prompt: text('prompt').notNull(),
    /** client idempotency key: retrying the same request returns the same picture instead of generating (and charging) twice */
    requestId: text('request_id'),
    mime: text('mime').notNull(),
    bytes: integer('bytes').notNull(),
    storageKey: text('storage_key').notNull(),
    /** sha256 of an UPLOADED picture's bytes: the same picture uploaded again (a retry, or twice) is the same asset, not a second copy */
    fileHash: text('file_hash'),
    providerCostUsd: numeric('provider_cost_usd', { precision: 14, scale: 8 }).notNull().default('0'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (t) => [index('generated_asset_user_idx').on(t.userId, t.createdAt), index('generated_asset_deck_idx').on(t.presentationId), uniqueIndex('generated_asset_request_uq').on(t.userId, t.requestId), index('generated_asset_file_hash_idx').on(t.userId, t.fileHash)],
)

/**
 * One row per export request (owner "Exports" section). PPTX is built on the server (status/bytes/duration are exact);
 * PDF/PNG/JPG/HTML render in the browser, which reports back through PATCH /exports/events/:id.
 */
export const exportEvent = pgTable(
  'export_event',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    presentationId: text('presentation_id').notNull(),
    format: text('format').notNull(), // pptx | pdf | png | jpg | html
    mode: text('mode').notNull(), // server | client
    status: text('status').notNull().default('started'), // started | success | failed
    slideCount: integer('slide_count'),
    bytes: integer('bytes'),
    durationMs: integer('duration_ms'),
    error: text('error'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('export_event_created_idx').on(t.createdAt), index('export_event_user_idx').on(t.userId, t.createdAt)],
)

/** Owner-controlled switches. A missing row means the code default (see flags/registry.ts); `rolloutPercent` buckets users by a stable hash of their id. */
export const featureFlag = pgTable('feature_flag', {
  key: text('key').primaryKey(),
  enabled: boolean('enabled').notNull(),
  rolloutPercent: integer('rollout_percent').notNull().default(100),
  /** optional plan restriction: only these plan ids get the flag (empty = everyone) */
  plans: jsonb('plans').$type<string[]>().notNull().default([]),
  /** a try-out on the live site: on for owner accounts (role admin) only, whatever the percentage and plans say */
  adminsOnly: boolean('admins_only').notNull().default(false),
  note: text('note'),
  updatedBy: text('updated_by'),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

/** When the owner was last e-mailed about each kind of problem (src/alerts/owner-alerts.ts): one mail per kind per cooldown, even across restarts and deploys. */
export const ownerAlertState = pgTable('owner_alert_state', {
  key: text('key').primaryKey(),
  lastSentAt: timestamp('last_sent_at').notNull().defaultNow(),
  sendCount: integer('send_count').notNull().default(1),
})

/**
 * Owner-entered readings of the cloud provider's own balance (e.g. Google Cloud "Free trial status" credit left, in INR).
 * Google has no public API for the trial-credit balance, so reconciliation compares the burn between two readings with what
 * our usage ledger recorded in the same window — the gap is spend we did not see (scripts, console use, other apps on the project).
 */
export const cloudBalanceCheckin = pgTable(
  'cloud_balance_checkin',
  {
    id: text('id').primaryKey(),
    provider: text('provider').notNull().default('google'),
    currency: text('currency').notNull().default('INR'),
    /** remaining credit (or, for kind=spent, cumulative spend) exactly as the provider console shows it */
    amount: numeric('amount', { precision: 14, scale: 2 }).notNull(),
    kind: text('kind').notNull().default('credit_remaining'), // credit_remaining | cumulative_spend
    /** when the console was read (not when the row was typed in) */
    readAt: timestamp('read_at').notNull().defaultNow(),
    note: text('note'),
    createdBy: text('created_by').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('cloud_checkin_read_idx').on(t.provider, t.readAt)],
)

/** The AI-assistant conversation of one presentation (survives reloads and devices). `body` is the message exactly as the editor renders it. */
export const aiChatMessage = pgTable(
  'ai_chat_message',
  {
    id: text('id').primaryKey(),
    presentationId: text('presentation_id').notNull().references(() => presentation.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    role: text('role').notNull(), // user | ai | error
    body: jsonb('body').$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('ai_chat_deck_idx').on(t.presentationId, t.createdAt)],
)

/**
 * What Edit with AI remembers (docs/ASSISTANT_MEMORY.md): lasting notes the person SAID in a deck's chat (who it is for, facts about them, how it should read, their rules),
 * per person. `presentationId` set = that deck's note; null = a personal note used in all their decks. Clearing a chat keeps these; deleting the deck or the account removes them.
 */
export const assistantMemory = pgTable(
  'assistant_memory',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    presentationId: text('presentation_id').references(() => presentation.id, { onDelete: 'cascade' }),
    kind: text('kind').$type<'about' | 'style' | 'rule'>().notNull(),
    text: text('text').notNull(),
    /** 'chat' = taken from a message; 'panel' = written or edited by the person in the Memory panel */
    source: text('source').$type<'chat' | 'panel'>().notNull().default('chat'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
    lastUsedAt: timestamp('last_used_at').notNull().defaultNow(),
  },
  (t) => [index('assistant_memory_owner_idx').on(t.userId, t.presentationId)],
)


/**
 * Every sign-up / failed sign-in / reset / verification request, kept briefly. Rate limits and lockouts are COUNTED from this table, so
 * they hold across API instances and restarts (an in-memory limiter resets on deploy and multiplies by the number of tasks).
 */
export const authAttempt = pgTable(
  'auth_attempt',
  {
    id: text('id').primaryKey(),
    kind: text('kind').notNull(), // signup | signin_fail | reset | verify
    ip: text('ip').notNull(),
    /** canonical email (or empty) */
    subject: text('subject').notNull().default(''),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('auth_attempt_ip_idx').on(t.kind, t.ip, t.createdAt), index('auth_attempt_subject_idx').on(t.kind, t.subject, t.createdAt)],
)

/**
 * View-only share links. The token IS the capability (192 random bits, never listed or guessable); revoking sets `revokedAt` and the link stops
 * working at once. At most one live link per presentation (partial unique index) so "Share" is idempotent.
 */
export const shareLink = pgTable(
  'share_link',
  {
    id: text('id').primaryKey(),
    presentationId: text('presentation_id').notNull().references(() => presentation.id, { onDelete: 'cascade' }),
    createdBy: text('created_by').notNull().references(() => user.id, { onDelete: 'cascade' }),
    token: text('token').notNull().unique(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    revokedAt: timestamp('revoked_at'),
    /** Pro / Gold: scrypt hash (`salt:hash`, hex) of the password viewers must enter; null = open link */
    passwordHash: text('password_hash'),
    /** Pro / Gold: the link stops working at this moment; null = never */
    expiresAt: timestamp('expires_at'),
    /** Pro and up: visitors give their email address before the deck opens (decks/share-gate.ts) */
    asksEmail: boolean('asks_email').notNull().default(false),
    /** a customer's own link: opens the deck with this row's words in its gaps (src/customers); null = the deck's ordinary link */
    customerRowId: text('customer_row_id').references((): AnyPgColumn => customerRow.id, { onDelete: 'cascade' }),
  },
  // one live ordinary link per deck, and one live link per customer
  (t) => [
    uniqueIndex('share_link_live_uq').on(t.presentationId).where(sql`${t.revokedAt} is null and ${t.customerRowId} is null`),
    uniqueIndex('share_link_customer_live_uq').on(t.customerRowId).where(sql`${t.revokedAt} is null and ${t.customerRowId} is not null`),
  ],
)

/**
 * One deck, many customers (docs/CUSTOMER_LISTS.md): the spreadsheet a person attached to a deck. The deck holds gaps ({Company}); each row fills them for one customer.
 * No deck is copied: a customer's version is made when their link is opened or their file is downloaded. These rows are often people's names, so they are deleted for good
 * with the list, the deck or the account.
 */
export const customerList = pgTable('customer_list', {
  id: text('id').primaryKey(),
  presentationId: text('presentation_id').notNull().unique().references(() => presentation.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  /** the column names, all different; a row's `values` are in this order */
  columns: jsonb('columns').$type<string[]>().notNull(),
  /** the choices a person made for a gap: a column's name, or null = leave the text as written. A gap not in here takes the column with the same name. */
  mapping: jsonb('mapping').$type<Record<string, string | null>>().notNull().default({}),
  /** the column that names a customer: in the list, in file names, and to keep a customer's link when a corrected file is uploaded */
  nameColumn: text('name_column').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})
export const customerRow = pgTable(
  'customer_row',
  {
    id: text('id').primaryKey(),
    listId: text('list_id').notNull().references(() => customerList.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    values: jsonb('values').$type<string[]>().notNull(),
  },
  (t) => [index('customer_row_list_idx').on(t.listId, t.position)],
)

/**
 * Collaborators on a presentation (Pro / Gold). An invitation is a row addressed to an EMAIL (canonical form); it becomes active when a signed-in,
 * verified account with that same mailbox accepts it. Collaborators edit the deck; everything they spend (AI edits, pictures) is charged to the OWNER.
 */
export const presentationMember = pgTable(
  'presentation_member',
  {
    id: text('id').primaryKey(),
    presentationId: text('presentation_id').notNull().references(() => presentation.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    emailCanonical: text('email_canonical').notNull(),
    userId: text('user_id').references(() => user.id, { onDelete: 'cascade' }),
    /** editor = changes the deck with the owner's plan; viewer = looks, presents and comments only (collab/access.ts) */
    role: text('role').$type<'editor' | 'viewer'>().notNull().default('editor'),
    status: text('status').$type<'pending' | 'active'>().notNull().default('pending'),
    token: text('token').notNull().unique(),
    invitedBy: text('invited_by').notNull().references(() => user.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    acceptedAt: timestamp('accepted_at'),
    expiresAt: timestamp('expires_at').notNull(),
  },
  (t) => [uniqueIndex('presentation_member_email_uq').on(t.presentationId, t.emailCanonical), index('presentation_member_user_idx').on(t.userId, t.status)],
)

/**
 * A company's brand kit (Pro: 1, Gold: 5): the colours, fonts and logo that "Apply brand" puts on a deck and that new decks can be
 * built in. One kit per user is the default. Pictures (logo, extra brand images) are generated_asset rows of kind logo / brand.
 */
/**
 * Every Morph match decision (generation/morph-match.ts): what was recommended for which topic, and what the person finally used. The owner reads it to see which topics have no
 * designed template (the "custom" decisions) and how often the recommendation is followed. Only the analysed topic is kept (not the whole prompt); deleted with the account.
 */
export const morphMatchLog = pgTable(
  'morph_match_log',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    /** a short hash of the prompt, to find this row again when the deck is started */
    promptHash: text('prompt_hash').notNull(),
    topic: text('topic').notNull(),
    category: text('category'),
    language: text('language').notNull().default('en'),
    /** template | custom */
    mode: text('mode').notNull(),
    templateId: text('template_id'),
    confidence: numeric('confidence', { precision: 4, scale: 2 }).notNull(),
    reason: text('reason').notNull(),
    candidates: jsonb('candidates').$type<{ id: string; name: string; slides: number; score: number }[]>().notNull().default([]),
    excluded: jsonb('excluded').$type<Record<string, number>>().notNull().default({}),
    /** what the deck was started with: a template id, or null for the AI-planned deck; unset until a deck is started */
    usedTemplate: text('used_template'),
    usedAt: timestamp('used_at'),
  },
  (t) => [index('morph_match_log_created_idx').on(t.createdAt), index('morph_match_log_user_hash_idx').on(t.userId, t.promptHash, t.createdAt)],
)

export const brandKit = pgTable(
  'brand_kit',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    primaryColor: text('primary_color'),
    accentColor: text('accent_color'),
    /** other brand colours worth keeping (hex), shown as swatches */
    extraColors: jsonb('extra_colors').$type<string[]>().notNull().default([]),
    headingFont: text('heading_font'),
    bodyFont: text('body_font'),
    logoAssetId: text('logo_asset_id'),
    /** logo width ÷ height */
    logoAspect: numeric('logo_aspect', { precision: 8, scale: 3 }),
    sourceUrl: text('source_url'),
    /** the brand's look (a website's dark or light page, its buttons' corner roundness in px; or the deck a kit was saved from): null = the deck's own */
    lookMode: text('look_mode').$type<'light' | 'dark'>(),
    lookRadius: integer('look_radius'),
    isDefault: boolean('is_default').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [index('brand_kit_user_idx').on(t.userId), uniqueIndex('brand_kit_default_uq').on(t.userId).where(sql`${t.isDefault}`)],
)

/** A theme made from a brand kit: only its inputs (the kit, a design, light or dark); the theme itself is worked out when used (packages/theme brand-theme.ts). */
export const brandTheme = pgTable(
  'brand_theme',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    kitId: text('kit_id').notNull().references(() => brandKit.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    designId: text('design_id').notNull(),
    mode: text('mode').$type<'light' | 'dark'>().notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('brand_theme_user_idx').on(t.userId, t.createdAt), check('brand_theme_mode_ok', sql`${t.mode} IN ('light','dark')`)],
)

/** Extra brand pictures in a kit (illustrations, icons, product shots) that can be dropped onto any slide. */
export const brandKitImage = pgTable(
  'brand_kit_image',
  {
    id: text('id').primaryKey(),
    kitId: text('kit_id').notNull().references(() => brandKit.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    assetId: text('asset_id').notNull(),
    name: text('name').notNull(),
    /** width ÷ height */
    aspect: numeric('aspect', { precision: 8, scale: 3 }).notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('brand_kit_image_kit_idx').on(t.kitId)],
)

/**
 * Comments (C6): working notes on a slide, kept apart from the deck document on purpose (so they never reach exports, Present mode, share
 * links, versions or the revision counter). A thread belongs to a deck and a slide id (+ an optional pin position 0..1); it opens with its first comment.
 */
export const commentThread = pgTable(
  'comment_thread',
  {
    id: text('id').primaryKey(),
    presentationId: text('presentation_id').notNull().references(() => presentation.id, { onDelete: 'cascade' }),
    slideId: text('slide_id').notNull(),
    /** pin position as a fraction of the slide (both set or both null) */
    x: numeric('x', { precision: 6, scale: 5 }),
    y: numeric('y', { precision: 6, scale: 5 }),
    /** the OBJECT the comment is on (an element id of the slide): its pin follows the object; x/y keep where it was, for when the object is removed */
    elementId: text('element_id'),
    status: text('status').$type<'open' | 'resolved'>().notNull().default('open'),
    createdBy: text('created_by').notNull().references(() => user.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    resolvedBy: text('resolved_by').references(() => user.id, { onDelete: 'set null' }),
    resolvedAt: timestamp('resolved_at'),
  },
  (t) => [index('comment_thread_deck_idx').on(t.presentationId, t.status)],
)

export const comment = pgTable(
  'comment',
  {
    id: text('id').primaryKey(),
    threadId: text('thread_id').notNull().references(() => commentThread.id, { onDelete: 'cascade' }),
    authorId: text('author_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    /** plain text; a mention is stored as `@{userId}` and shown with the person's current name */
    body: text('body').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    editedAt: timestamp('edited_at'),
  },
  (t) => [index('comment_thread_idx').on(t.threadId, t.createdAt)],
)

/** When a person last opened a deck's comments (unread = comments by others after this) and when they were last emailed about a mention there. */
export const commentSeen = pgTable(
  'comment_seen',
  {
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    presentationId: text('presentation_id').notNull().references(() => presentation.id, { onDelete: 'cascade' }),
    seenAt: timestamp('seen_at').notNull().defaultNow(),
    lastMentionMailAt: timestamp('last_mention_mail_at'),
  },
  (t) => [uniqueIndex('comment_seen_uq').on(t.userId, t.presentationId)],
)

/** The people who typed their email address to open a link that asks for it (decks/share-gate.ts): one row per address and link. Gone with the link, with "clear analytics" and after the same time as the visits. */
export const shareViewer = pgTable(
  'share_viewer',
  {
    id: text('id').primaryKey(),
    presentationId: text('presentation_id').notNull().references(() => presentation.id, { onDelete: 'cascade' }),
    linkId: text('link_id').notNull().references(() => shareLink.id, { onDelete: 'cascade' }),
    /** as the visitor typed it: nobody checked that the address is theirs */
    email: text('email').notNull(),
    emailCanonical: text('email_canonical').notNull(),
    firstAt: timestamp('first_at').notNull().defaultNow(),
    lastAt: timestamp('last_at').notNull().defaultNow(),
    opens: integer('opens').notNull().default(1),
  },
  (t) => [uniqueIndex('share_viewer_link_email_uq').on(t.linkId, t.emailCanonical), index('share_viewer_deck_idx').on(t.presentationId, t.lastAt)],
)

/**
 * Share-link analytics (C7): one row per visit to a view-only link. No IP, no user-agent text, no cookie: the visitor is a one-way hash of a random id the
 * browser keeps (different for every presentation), the device is a coarse class, the source is a host name, the country comes from the hosting network when
 * it provides one. Time per slide is kept as slide id → milliseconds.
 */
export const shareView = pgTable(
  'share_view',
  {
    id: text('id').primaryKey(),
    presentationId: text('presentation_id').notNull().references(() => presentation.id, { onDelete: 'cascade' }),
    linkId: text('link_id').notNull().references(() => shareLink.id, { onDelete: 'cascade' }),
    visitorHash: text('visitor_hash').notNull(),
    /** who it was, when the link asked for an email address; null = not asked, or taken off the list */
    viewerId: text('viewer_id').references(() => shareViewer.id, { onDelete: 'set null' }),
    startedAt: timestamp('started_at').notNull().defaultNow(),
    lastSeenAt: timestamp('last_seen_at').notNull().defaultNow(),
    durationMs: integer('duration_ms').notNull().default(0),
    /** furthest slide reached (0-based) and the deck's slide count when last reported */
    maxSlide: integer('max_slide').notNull().default(0),
    slideCount: integer('slide_count').notNull().default(0),
    completed: boolean('completed').notNull().default(false),
    slideMs: jsonb('slide_ms').$type<Record<string, number>>().notNull().default({}),
    device: text('device').$type<'phone' | 'tablet' | 'computer'>().notNull().default('computer'),
    country: text('country'),
    referrerHost: text('referrer_host'),
  },
  (t) => [index('share_view_deck_idx').on(t.presentationId, t.startedAt), index('share_view_visitor_idx').on(t.linkId, t.visitorHash, t.lastSeenAt)],
)

/**
 * Website content written by the owner in the dashboard: blog articles, short tech news and "how to use" guides share one table
 * (`kind`). Only `published` rows whose `published_at` has passed are public; a future date schedules a post.
 */
export const post = pgTable(
  'post',
  {
    id: text('id').primaryKey(),
    kind: text('kind').notNull(), // blog | news | guide
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    summary: text('summary').notNull().default(''), // blog: excerpt; news: the short story itself; guide: one-line description
    body: text('body').notNull().default(''), // Markdown (no raw HTML)
    coverUrl: text('cover_url'),
    coverAlt: text('cover_alt'),
    coverCredit: text('cover_credit'), // news: whose picture it is when it is the story's own preview (linked from the publisher, never copied)
    videoUrl: text('video_url'), // news: a video the story has (a link, opened on the publisher's or YouTube's page)
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    section: text('section'), // guides: the group it is listed under
    sortOrder: integer('sort_order').notNull().default(0), // guides: order inside the group
    sourceName: text('source_name'), // news: who reported it
    sourceUrl: text('source_url'), // news: link to the original
    trending: boolean('trending').notNull().default(false), // news: shown in the Trending strip
    featured: boolean('featured').notNull().default(false), // blog: the big card at the top
    seoTitle: text('seo_title'),
    seoDescription: text('seo_description'),
    authorName: text('author_name').notNull().default('SlidesDone team'),
    authorUserId: text('author_user_id').references(() => user.id, { onDelete: 'set null' }),
    status: text('status').notNull().default('draft'), // draft | published
    publishedAt: timestamp('published_at'),
    readingMinutes: integer('reading_minutes').notNull().default(1),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('post_kind_slug_uq').on(t.kind, t.slug), index('post_public_idx').on(t.kind, t.status, t.publishedAt), check('post_kind_ok', sql`${t.kind} IN ('blog','news','guide')`), check('post_status_ok', sql`${t.status} IN ('draft','published')`)],
)

/**
 * The daily news desk (src/news): one row per day it ran. `day` is the India date (YYYY-MM-DD), unique, so two servers or a restart can never post twice in a day.
 * `log` keeps what was weighed (each candidate with its score parts) so the owner can see why a story was chosen.
 */
export const newsRun = pgTable(
  'news_run',
  {
    id: text('id').primaryKey(),
    day: text('day').notNull(),
    status: text('status').notNull().default('running'), // running | published | failed | skipped
    postId: text('post_id'),
    log: jsonb('log').$type<unknown>(),
    error: text('error'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    finishedAt: timestamp('finished_at'),
  },
  (t) => [uniqueIndex('news_run_day_uq').on(t.day)],
)

/** A message sent from the website's Support page. Read and answered by the owner in the dashboard (Control → Support). Screenshots are kept in asset storage. */
export const supportTicket = pgTable(
  'support_ticket',
  {
    id: text('id').primaryKey(),
    email: text('email').notNull(),
    message: text('message').notNull(),
    files: jsonb('files').$type<{ key: string; name: string; mime: string; bytes: number }[]>().notNull().default([]),
    userId: text('user_id').references(() => user.id, { onDelete: 'set null' }), // set when the sender was signed in
    status: text('status').notNull().default('new'), // new | resolved
    ip: text('ip'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [index('support_ticket_status_idx').on(t.status, t.createdAt), check('support_ticket_status_ok', sql`${t.status} IN ('new','resolved')`)],
)

/**
 * A design the person uploaded as a file ("same format, different data", docs/TEMPLATE_FROM_FILE.md). `data` is the importer's whole `UploadedTemplate` (theme, slides, slots, chrome, fonts, warnings);
 * its pictures are the person's own `generated_asset` rows of kind `template`. Newest first, capped per person (MAX_USER_TEMPLATES in template-import/user-templates.ts).
 */
export const userTemplate = pgTable(
  'user_template',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    sourceFilename: text('source_filename').notNull(),
    aspect: text('aspect').notNull(),
    slideCount: integer('slide_count').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('user_template_user_idx').on(t.userId, t.createdAt)],
)

/**
 * The website's own text in other languages (routes/i18n.ts): one row per (language, source text), translated once by the model and then served to everyone from here, so a language
 * switch costs a database read, not a model call. `hash` is the hash of the source text (the table stays small: the sources are the site's own sentences).
 */
export const uiTranslation = pgTable(
  'ui_translation',
  {
    lang: text('lang').notNull(),
    hash: text('hash').notNull(),
    source: text('source').notNull(),
    text: text('text').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.lang, t.hash] })],
)

/**
 * Which door Gemini is reached through, and in which order (owner dashboard → AI sources): `gemini_free` (the free keys), `gemini_paid` (the paid AI Studio key), `openrouter`.
 * Only the choice lives here; the KEYS stay in the server's secrets and are never stored, returned or logged. One row per source, seeded on first read.
 */
export const aiSource = pgTable('ai_source', {
  id: text('id').primaryKey(),
  /** 0 = tried first */
  position: integer('position').notNull(),
  enabled: boolean('enabled').notNull(),
  updatedBy: text('updated_by'),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})
