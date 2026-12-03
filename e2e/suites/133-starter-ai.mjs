import { API, expect, launch, suite } from '../lib.mjs'
import { JSON_HEADERS, api, newDeck, openDeck, person } from '../kits-lib.mjs'

/**
 * Starter (free) has Edit with AI on its own credits (owner, 2026-12-03; migration 0065), in a real browser with ONE real AI call:
 * the panel opens (no upgrade window), the change is made and saved, it is charged from the 150 free credits, and what stays paid
 * (export) still asks to upgrade.
 */
const box = (p) => p.getByLabel('Message to the AI assistant')
const TITLE = 'Free plan title'

export default async function () {
  const s = suite('133-starter-ai')
  const b = await launch()
  try {
    const A = await person(b, 'starterai') // no plan = Starter
    const p = A.p
    const ent = (await api.get(A, '/me/entitlements')).data
    expect(ent.plan?.id === 'starter' || ent.planId === 'starter', 'the account is not on Starter')
    const before = ent.credits.balance
    const id = await newDeck(A, 'Starter deck')
    await openDeck(p, id)

    await s.check('a free user changes a slide with Edit with AI: no upgrade window, the change is saved, charged from the free credits', p, async () => {
      await p.getByRole('button', { name: 'Edit with AI' }).click()
      await box(p).waitFor({ timeout: 15000 })
      expect(!(await p.getByRole('dialog').filter({ hasText: /upgrade/i }).count()), 'an upgrade window opened')
      await p.waitForFunction(() => !document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: 20000 })
      await box(p).fill(`Change the title of slide 1 to "${TITLE}"`)
      await box(p).press('Enter')
      await p.waitForFunction(() => document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: 10000 })
      await p.waitForFunction(() => !document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: 150000 })
      expect(!(await p.getByRole('dialog').filter({ hasText: /upgrade/i }).count()), 'an upgrade window opened after sending')
      await p.waitForFunction(() => /^Saved$/.test(document.querySelector('[data-testid="save-status"]')?.textContent?.trim() ?? ''), null, { timeout: 30000 })
      const slide = JSON.stringify((await api.get(A, `/presentations/${id}`)).data.document.slides[0])
      expect(slide.includes(TITLE), 'the title was not changed to the words asked')
      const after = (await api.get(A, '/me/entitlements')).data.credits.balance
      expect(after < before && after > 0, `credits ${before} → ${after}`)
    })

    await s.check('what stays paid still asks: export opens the upgrade window', p, async () => {
      const r = await A.ctx.request.post(`${API}/api/v1/exports`, { headers: JSON_HEADERS, data: { presentationId: id, format: 'pptx' } })
      expect(r.status() === 403, `export answered ${r.status()}`)
      expect((await r.json()).error?.code === 'UPGRADE_REQUIRED', 'export was not refused as a plan feature')
    })
  } finally {
    await b.close()
  }
  return s.done()
}
