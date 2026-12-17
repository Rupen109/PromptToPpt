import type { MiddlewareHandler } from 'hono'
import { nanoid } from 'nanoid'
import { creditPrice, refundCredits, reserveCredits } from '../billing/credits.ts'
import { getEntitlements } from '../billing/entitlements.ts'
import { env } from '../env.ts'
import type { AppEnv } from '../middleware/session.ts'
import { clientIp, rateLimit } from '../middleware/rate-limit.ts'

/**
 * Who pays for an AI free tool (speaker notes, topic ideas, PPT summary): a visitor without an account uses the free allowance (a few runs a day per tool
 * and visitor, plus the free tools' shared limits in limits.ts); a signed-in person pays with credits like everywhere else in the product, and their own
 * visitor allowance is never touched. Prices are credit_cost rows (billing/seed.ts), set from the measured provider cost ÷ $0.00115.
 */
export type ToolAction = 'speaker_notes' | 'topic_ideas' | 'ppt_summary'

/** a middleware that runs only for visitors without an account (signed-in people pay with credits instead) */
export const visitorsOnly = (mw: MiddlewareHandler<AppEnv>): MiddlewareHandler<AppEnv> => (c, next) => (c.get('session') ? next() : mw(c, next))

/** one tool's own daily allowance per visitor (FREE_AI_TOOL_IP_DAY), counted per tool so using one tool never uses up another */
export const visitorDay = (tool: string, what: string) => rateLimit({
  windowMs: 86_400_000, max: env.FREE_AI_TOOL_IP_DAY, key: (c) => `${tool}:${clientIp(c)}`,
  message: `You've made today's free ${what}. Sign up free to keep going (free monthly credits included), or come back tomorrow.`,
})

export interface ToolCharge { userId: string; action: ToolAction; ref: string; credits: number }

/** Takes the credits for one run BEFORE the model is asked (402 when they are not there). `units`: how many priced blocks the run is (speaker notes: per started 10 slides). */
export async function reserveTool(userId: string, action: ToolAction, units = 1): Promise<ToolCharge> {
  await getEntitlements(userId) // grants this period's allowance first, so a new account has its free credits
  const credits = (await creditPrice(action, 'starter')) * Math.max(1, units)
  const ref = nanoid(20)
  await reserveCredits(userId, credits, action, ref, { strict: true })
  return { userId, action, ref, credits }
}

/** gives the credits back (the model failed, or gave nothing usable) */
export const refundTool = (charge: ToolCharge | null) => (charge ? refundCredits(charge.userId, charge.action, charge.ref) : Promise.resolve())
