import { themeWithKit } from '../brand/apply.ts'
import { assertBrand, getKit } from '../brand/kits.ts'
import type { getEntitlements } from '../billing/entitlements.ts'
import type { Theme } from '@prompttoppt/validation'
import { ContentProblem } from './content-problem.ts'

/** A person's own brand kit, ready to put on a design: plan checked, their kit only. Undefined when no kit was asked for. */
export async function brandLook(userId: string, ent: Pick<Awaited<ReturnType<typeof getEntitlements>>, 'features'>, kitId: string | undefined) {
  if (!kitId) return undefined
  assertBrand(ent)
  const kit = await getKit(userId, kitId)
  if (!kit) throw new ContentProblem([`There is no brand kit "${kitId}". Use an id from list_brand_kits, or leave it out.`])
  return { name: kit.name, mode: kit.look.mode ?? undefined, on: (theme: Theme): Theme => themeWithKit(theme, kit) }
}
