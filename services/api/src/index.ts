import { purgeConnectorKeys } from './connector/purge.ts'
import { serve } from '@hono/node-server'
import { app } from './app.ts'
import { env } from './env.ts'
import { seedBilling } from './billing/seed.ts'
import { aiConfigured, catalog } from './ai/gateway.ts'
import { startWorker } from './generation/worker.ts'
import { startMediaWorker } from './media/worker.ts'
import { purgeExpiredDrafts } from './routes/drafts.ts'
import { purgeOldShareViews } from './routes/share-analytics.ts'
import { reclaimRefunded, settleStaleRequests } from './assistant/settle.ts'
import { sweepStuckOperations, sweepStuckPictures } from './assistant/operations.ts'
import { startOwnerWatch } from './alerts/watch.ts'
import { startNewsDesk } from './news/schedule.ts'
import { startPlanReminders } from './billing/once.ts'

await seedBilling() // idempotent: inserts the default plan catalogue only if missing
// A key with no models to serve (AI_PROVIDER names a backend the catalogue has no rows for) would otherwise show up only as "the AI service is busy" on every request: say it at startup
if (aiConfigured && (await catalog()).rows.length === 0) console.error(`[ai] AI_PROVIDER=${env.AI_PROVIDER} is configured but the model catalogue has no enabled models for it, so every AI request will fail. Check the AI sources in the owner dashboard (at least one with a key must be on), or add catalogue rows.`)

const server = serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`API listening on http://localhost:${info.port}`)
})

const worker = env.RUN_WORKER ? startWorker() : null
const stopMediaWorker = env.RUN_WORKER ? startMediaWorker() : () => {}
const purge = setInterval(() => void purgeExpiredDrafts().catch((e) => console.error('[purge]', e)), 10 * 60_000)
purge.unref()
// AI assistant requests whose browser never reported are settled against the saved deck (a change that was never saved is refunded)
const settleAssist = setInterval(() => void settleStaleRequests().then(() => reclaimRefunded()).catch((e) => console.error('[assist settle]', e)), 5 * 60_000)
settleAssist.unref()
// AI requests and pictures the server lost mid-way (a restart): finished as interrupted and their credits given back (assistant/operations.ts)
const sweepAi = setInterval(() => void sweepStuckOperations().then(() => sweepStuckPictures()).catch((e) => console.error('[ai sweep]', e)), 5 * 60_000)
sweepAi.unref()
// the owner's alert e-mails (Gemini credit, disk, bursts of server errors): src/alerts
const stopOwnerWatch = env.RUN_WORKER ? startOwnerWatch() : () => {}
// the daily trending-news item (src/news): read the sources, pick what people are covering and searching for, write it, publish it
const stopNewsDesk = env.RUN_WORKER && env.NEWS_DESK ? startNewsDesk() : () => {}
// plans paid once do not renew by themselves: their owners are e-mailed a few days before the end (billing/once.ts)
const stopPlanReminders = env.RUN_WORKER ? startPlanReminders() : () => {}
const purgeViews = setInterval(() => void purgeOldShareViews().catch((e) => console.error('[purge views]', e)), 6 * 3600_000)
purgeViews.unref()
const purgeKeys = setInterval(() => void purgeConnectorKeys().catch((e) => console.error('[purge connector keys]', e)), 6 * 3600_000)
purgeKeys.unref()

// A failure inside an outbound request to a site a user pointed us at (bad encoding, reset socket, ...) must never take the API down
// for everyone else. Those are logged and survived; anything else is a real bug in our own state, so exit and let the platform restart us.
const isOutboundError = (e: unknown) => {
  const x = e as { code?: string; stack?: string; name?: string } | null
  return !!x && (/undici|node:zlib|node:internal\/deps\/undici/.test(x.stack ?? '') || /^(UND_ERR|ECONN|ETIMEDOUT|EPIPE|ENOTFOUND|EAI_AGAIN|ERR_(STREAM|ZLIB|HTTP2))/.test(x.code ?? '') || x.name === 'AbortError' || x.name === 'TimeoutError')
}
process.on('unhandledRejection', (e) => console.error('[unhandledRejection]', isOutboundError(e) ? 'outbound request failed:' : '', e))
process.on('uncaughtException', (e) => {
  console.error('[uncaughtException]', e)
  if (!isOutboundError(e)) process.exit(1)
})

// Graceful shutdown so ECS/Fargate rolling deploys drain in-flight requests.
for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, () => {
    stopMediaWorker()
    server.close()
    // running decks get a short time to finish; the rest are handed back and resumed by another worker from their checkpoints
    void (worker ? worker.stop() : Promise.resolve()).finally(() => process.exit(0))
  })
