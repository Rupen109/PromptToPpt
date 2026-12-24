import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware, getOAuthState } from 'better-auth/api'
import { haveIBeenPwned } from 'better-auth/plugins'
import { eq } from 'drizzle-orm'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { db } from './db/index.ts'
import * as schema from './db/schema.ts'
import { env, isProd } from './env.ts'
import { connectorSignIn } from './connector/sign-in.ts'
import { applyPendingGrant, hasPendingGrant } from './billing/grants.ts'
import { visitorCountry } from './lib/country.ts'
import * as mail from './lib/email-templates.ts'
import { sendMail } from './lib/mailer.ts'
import { signupSource } from './lib/signup-source.ts'
import { canonicalEmail, signupAllowed } from './security/email.ts'

/**
 * Single identity provider for web (Next.js) and editor (React).
 * Session cookie is httpOnly; in production it is scoped to COOKIE_DOMAIN
 * (e.g. .slidesdone.app) so www/app/api subdomains share one login.
 */
/** How long the confirmation and password-reset links in our e-mails work (the e-mails say "30 minutes": change both together). */
export const LINK_VALID_SECONDS = 30 * 60

/**
 * The same mailbox can be written more than one way (`first.last@gmail.com`, `firstlast@gmail.com`, `first+x@gmail.com`). Better Auth finds a person's existing account by the exact
 * address, so a Google or Microsoft sign-in spelled differently from the sign-up looked like a brand-new person and was refused as "User already exists". When the provider has
 * verified the address and an account for the same mailbox exists, the sign-in is pointed at that account's own address, so the provider is linked to it and the person gets in.
 * An address the provider has not verified is never matched this way.
 */
export async function existingAddressFor(profile: { email?: string | null; email_verified?: unknown }): Promise<{ email: string } | Record<string, never>> {
  const email = profile.email?.trim().toLowerCase()
  if (!email || (profile.email_verified !== true && profile.email_verified !== 'true')) return {}
  const [existing] = await db.select({ email: schema.user.email }).from(schema.user).where(eq(schema.user.emailCanonical, canonicalEmail(email))).limit(1)
  return existing && existing.email.toLowerCase() !== email ? { email: existing.email } : {}
}

export const auth = betterAuth({
  baseURL: env.API_URL,
  secret: env.AUTH_SECRET,
  database: drizzleAdapter(db, { provider: 'pg', schema }),
  trustedOrigins: [env.WEB_URL, env.EDITOR_URL],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    maxPasswordLength: 128, // hashing cost is per byte: unbounded passwords are a CPU-exhaustion attack
    // Unverified addresses cannot sign in, so they cannot spend anything: this is what stops free-credit farming with made-up mailboxes.
    requireEmailVerification: env.REQUIRE_EMAIL_VERIFICATION,
    autoSignIn: !env.REQUIRE_EMAIL_VERIFICATION,
    resetPasswordTokenExpiresIn: LINK_VALID_SECONDS, // the reset e-mail says "30 minutes"
    revokeSessionsOnPasswordReset: true, // a reset signs the attacker out too
    sendResetPassword: async ({ user, url }) => {
      await sendMail({ to: user.email, ...mail.resetPassword({ name: user.name, url }) })
    },
    // a reset signs everyone out (see above): tell the owner of the mailbox, in case it was not them
    onPasswordReset: async ({ user }) => {
      void sendMail({ to: user.email, ...mail.passwordChanged({ name: user.name }) }).catch((e) => console.error('[password-changed mail]', (e as Error).message)) // not awaited: the reset does not wait for the mail provider
    },
  },
  emailVerification: {
    expiresIn: LINK_VALID_SECONDS, // the confirmation e-mail says "30 minutes"
    sendOnSignUp: env.REQUIRE_EMAIL_VERIFICATION,
    sendOnSignIn: env.REQUIRE_EMAIL_VERIFICATION,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      // Whatever asked for this mail (sign-up, a log-in attempt, "send a new link"), the link always comes back to our page: success signs the person in and moves on,
      // an old or damaged link shows a plain message with a way to get a new one. Without a callback the API would answer with raw JSON.
      const link = new URL(url)
      if (!/^https?:\/\//.test(link.searchParams.get('callbackURL') ?? '')) link.searchParams.set('callbackURL', `${env.WEB_URL}/verify-email`)
      await sendMail({ to: user.email, ...mail.verifyEmail({ name: user.name, url: link.toString() }) })
    },
    // the account is real now: say hello (best effort, never blocks the sign-in)
    afterEmailVerification: async (user) => {
      void sendMail({ to: user.email, ...mail.welcome({ name: user.name }) }).catch((e) => console.error('[welcome mail]', (e as Error).message)) // not awaited: the link opens the app now, the mail follows
    },
  },
  // Better Auth's own limiter mis-buckets behind multi-hop proxies (one shared bucket for everyone); ours is database-backed, see security/auth-guard.ts
  rateLimit: { enabled: false },
  // each button on the log-in page appears only when its keys are set (see NEXT_PUBLIC_*_AUTH on the website)
  socialProviders: {
    ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET, prompt: 'select_account' as const, mapProfileToUser: existingAddressFor } } : {}),
    ...(env.MICROSOFT_CLIENT_ID && env.MICROSOFT_CLIENT_SECRET ? { microsoft: { clientId: env.MICROSOFT_CLIENT_ID, clientSecret: env.MICROSOFT_CLIENT_SECRET, tenantId: env.MICROSOFT_TENANT_ID, prompt: 'select_account' as const, mapProfileToUser: existingAddressFor } } : {}),
  },
  // A reset asked for an address Better Auth does not know (it looks up the exact address, says nothing, sends nothing): the person would wait for a mail that never
  // comes. So: the same mailbox under another form (a+x@ / dots in Gmail, the account's canonical address) gets the real reset link at the account's own address,
  // and an address with no account gets a "no account uses this email" mail. The page answer stays the same either way (nothing tells a visitor which addresses
  // exist), the mails go out after the answer, and auth-guard's per-address and per-IP reset limits have already counted this request.
  hooks: {
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== '/request-password-reset' && ctx.path !== '/forget-password') return
      const body = (ctx.body ?? {}) as { email?: unknown; redirectTo?: unknown }
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
      if (!email.includes('@') || email.length > 254) return
      void (async () => {
        const [exact] = await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.email, email)).limit(1)
        if (exact) return // Better Auth sent the reset link
        const [same] = await db.select({ email: schema.user.email }).from(schema.user).where(eq(schema.user.emailCanonical, canonicalEmail(email))).limit(1)
        if (same) await auth.api.requestPasswordReset({ body: { email: same.email, ...(typeof body.redirectTo === 'string' ? { redirectTo: body.redirectTo } : {}) } })
        else await sendMail({ to: email, ...mail.noAccount({ email }) })
      })().catch((e) => console.error('[reset: no exact account]', (e as Error).message))
    }),
  },
  databaseHooks: {
    user: {
      // the source is set once, at sign-up: updating the profile can never rewrite it (it is a client-settable field only so the sign-up body can carry it)
      update: { before: async () => ({ data: { signupSource: undefined } }) },
      create: {
        // Record the signup country from our edge header (analytics + pricing display). Null if unknown.
        before: async (user, ctx) => {
          // QA is invite-only (its AI runs on a free daily allowance): an address not on SIGNUP_ALLOWED_EMAILS cannot make an account, by password or Google/Microsoft
          // an address the owner granted a plan to may sign up even while sign-up is invite-only (billing/grants.ts)
          if (!signupAllowed(user.email, env.SIGNUP_ALLOWED_EMAILS) && !(await hasPendingGrant(user.email))) throw new APIError('FORBIDDEN', { message: 'Sign-up on this test site is by invitation only.' })
          const country = ctx?.request ? visitorCountry(ctx.request.headers) : null
          // One mailbox = one account, whichever way it arrives (password sign-up or Google): `a+1@gmail.com` cannot farm a second allowance.
          const emailCanonical = canonicalEmail(user.email)
          const [existing] = await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.emailCanonical, emailCanonical)).limit(1)
          if (existing) throw new APIError('UNPROCESSABLE_ENTITY', { message: 'User already exists. Use another email.' })
          // where they came from (a blog call-to-action's ?from=): by password it arrives in the sign-up body, by Google / Microsoft it rode along in the sign-in state; only our own tag shape is kept
          const fromState = ((await getOAuthState().catch(() => null)) as { signupSource?: unknown } | null)?.signupSource
          return { data: { ...user, country, emailCanonical, signupSource: signupSource((user as { signupSource?: unknown }).signupSource ?? fromState) } }
        },
        // Google / Microsoft sign-ups arrive already verified (no confirmation mail, so no "afterEmailVerification"): welcome them here
        after: async (user) => {
          // a plan the owner granted to this address before it had an account is put on it now (billing/grants.ts; never fails the sign-up)
          await applyPendingGrant(user.id, user.email)
          if (user.emailVerified) void sendMail({ to: user.email, ...mail.welcome({ name: user.name }) }).catch((e) => console.error('[welcome mail]', (e as Error).message))
        },
      },
    },
  },
  user: {
    additionalFields: {
      // input:false → clients can never set their own role at signup/update
      role: { type: 'string', defaultValue: 'user', input: false },
      country: { type: 'string', required: false, input: false },
      signupSource: { type: 'string', required: false, input: true },
      emailCanonical: { type: 'string', required: false, input: false },
    },
  },
  // known-breached passwords are refused (k-anonymity lookup: only a hash prefix leaves the server). Production only: it needs the network.
  plugins: [
    ...connectorSignIn(), // Claude and ChatGPT ask a person for access to their decks (src/connector)
    ...(isProd ? [haveIBeenPwned({ customPasswordCompromisedMessage: 'That password appears in known data breaches. Please choose a different one.' })] : []),
  ],
  disabledPaths: ['/token'], // the token plugin's own "give this browser a token" address: nothing uses it, and a login must never turn into a token without the person allowing an app
  session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
  advanced: {
    // E-mails (confirmation, reset, welcome) go out in the background: the person is signed in / redirected as soon as the account work is done, not after the mail provider has answered (a slow provider delayed every sign-up and Google sign-in). A failure is logged by Better Auth.
    backgroundTasks: { handler: (promise: Promise<unknown>) => { void promise } },
    useSecureCookies: isProd,
    cookiePrefix: env.COOKIE_PREFIX,
    ...(env.COOKIE_DOMAIN ? { crossSubDomainCookies: { enabled: true, domain: env.COOKIE_DOMAIN } } : {}),
  },
})

export type Session = typeof auth.$Infer.Session
