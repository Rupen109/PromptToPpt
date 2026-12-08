import { defineConfig } from 'vitest/config'

try {
  process.loadEnvFile('.env')
} catch {
  /* CI provides env directly */
}

export default defineConfig({ test: { globalSetup: ['./test-global-setup.ts'], setupFiles: ['./src/test-setup.ts'], env: {
      AI_PROVIDER: 'mock', APP_ENV: 'development', SUPPORT_IP_HOUR: '8', // src/routes/support.test.ts counts its sends against this
      // never the developer's real test keys: payment tests stub the provider and must be deterministic
      RAZORPAY_KEY_ID: 'rzp_test_unitkey00000', RAZORPAY_KEY_SECRET: 'unit-test-key-secret', RAZORPAY_WEBHOOK_SECRET: 'unit-test-webhook-secret-0123456789',
      RAZORPAY_INTERNATIONAL: 'false', BILLING_FORCE_CURRENCY: '',
      // the developer may run the app with e-mail confirmation on (REQUIRE_EMAIL_VERIFICATION=true in .env): tests sign people up and expect a session
      REQUIRE_EMAIL_VERIFICATION: 'false',
      // the developer may run the app with test payments on (PAYMENTS_SIMULATOR=true in .env); the payment tests stub the real provider, and the simulator suite switches it on itself
      PAYMENTS_SIMULATOR: 'false',
      // tests create many accounts from one address: the abuse limits are exercised explicitly in src/security; never call real picture providers from tests
      AUTH_SIGNUPS_PER_IP_HOUR: '100000', AUTH_SIGNUPS_PER_IP_DAY: '100000', AUTH_SIGNIN_FAILS_PER_EMAIL: '100000', AUTH_SIGNIN_FAILS_PER_IP: '100000', AUTH_RESET_PER_EMAIL_HOUR: '100000', AUTH_RESET_PER_IP_HOUR: '100000',
      // the test suite itself books (mock) costs at real model prices: keep the spend breaker out of unrelated tests; src/security/spend-breaker.test.ts sets tiny budgets explicitly
      AI_BUDGET_USD_HOUR: '1000000', AI_BUDGET_USD_DAY: '1000000', AI_USER_USD_DAY: '1000000',
      // the developer's .env may hold the real Cloudflare Turnstile secret (to try the bot check locally): tests sign people up with no widget, and the captcha tests set their own verifier
      TURNSTILE_SECRET_KEY: '',
      PEXELS_API_KEY: '', UNSPLASH_ACCESS_KEY: '', UNPLASH_ACCESS_KEY: '',
      // local dev runs the FREE Gemini key (IS_QA=true in .env, docs/RELEASES.md) and the live site is invite-only: the suite tests the paid catalogue and open
      // sign-up; the free-tier and invite tests (src/ai/models.test.ts, src/security/qa-site.test.ts) set what they need themselves. (AI_KEY_TIER is the old switch: emptied.)
      IS_QA: 'false', AI_KEY_TIER: '', SIGNUP_ALLOWED_EMAILS: '', COOKIE_PREFIX: 'better-auth',
    }, include: ['src/**/*.test.ts'], testTimeout: 15_000, fileParallelism: false } })
