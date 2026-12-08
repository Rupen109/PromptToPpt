import { EDITOR, expect, launch, suite } from '../lib.mjs'
import { api, person } from '../kits-lib.mjs'

/**
 * Sources that disagree (docs/EDIT_WITH_AI_AUDIT.md, pass F part 3), in a real browser with the real model:
 *  - two attached documents give different 2024 revenue; asking for the 2024 revenue on slide 2 is answered with a question that names both values and where each comes from,
 *    and nothing on the slide changes;
 *  - choosing one value writes that value on the slide (and not the other).
 */
const A_DOC = 'Annual report 2024. Revenue for 2024 was 4.2 crore rupees, up from 3.1 crore in 2023. We have 120 staff across three cities.'
const B_DOC = 'Investor update, January 2025. In 2024 our revenue reached 3.9 crore rupees. Headcount: 120 people. We plan to open a fourth city in 2025.'

export default async function () {
  const s = suite('140-source-conflicts')
  const b = await launch()
  try {
    const A = await person(b, 'conflict', 'pro')
    const { p } = A
    const id = (await api.post(A, '/presentations', { templateId: 'pitch-launchpad' })).data.id
    const slide2 = async () => JSON.stringify((await api.get(A, `/presentations/${id}`)).data.document.slides[1])
    const panel = () => p.getByRole('complementary', { name: 'AI assistant' })
    const box = () => p.getByLabel('Message to the AI assistant')
    const idle = () => p.waitForFunction(() => document.querySelector('textarea[aria-label="Message to the AI assistant"]')?.disabled === false, null, { timeout: 180000 })
    /** the answer is in when "Working on it" has come and gone */
    const answered = async () => { await p.getByText('Working on it').waitFor({ state: 'visible', timeout: 20000 }); await p.getByText('Working on it').waitFor({ state: 'detached', timeout: 180000 }); await idle(); await p.waitForTimeout(800) }
    const send = async (text) => { await box().fill(text); await box().press('Enter'); await answered() }
    // CONVO=<file>: the conversation is written there after each check, for reading a failure
    const dump = async () => { if (process.env.CONVO) (await import('node:fs')).writeFileSync(process.env.CONVO, await panel().getByRole('log').innerText()) }
    const attach = async (title, text) => {
      await p.getByRole('button', { name: 'Attach a file or link' }).click()
      const dlg = p.getByRole('dialog', { name: 'Add sources' }); await dlg.waitFor()
      await dlg.getByRole('tab', { name: 'Paste text' }).click()
      await dlg.getByLabel('Title').fill(title); await dlg.getByLabel('Text').fill(text)
      await dlg.getByRole('button', { name: 'Add source' }).click()
      await p.getByLabel('Attached to this message').getByText(title).waitFor({ timeout: 15000 })
    }

    await p.goto(`${EDITOR}/edit/${id}`, { waitUntil: 'networkidle' })
    await p.locator('[data-testid="stage"]').waitFor({ timeout: 20000 })
    await p.getByRole('button', { name: /Edit with AI/ }).click(); await panel().waitFor()
    const before = await slide2()

    await s.check('two documents give different 2024 revenue: I am asked which to use (both values, where each comes from) and slide 2 is unchanged', p, async () => {
      await attach('Annual report 2024', A_DOC)
      await attach('Investor update', B_DOC)
      await send('Rewrite slide 2 so it states our 2024 revenue, using the documents I attached')
      const log = await panel().getByRole('log').innerText(); await dump()
      expect(/Your sources disagree on/.test(log) && /4\.2/.test(log.slice(-500)) && /3\.9/.test(log.slice(-500)) && /Annual report 2024/.test(log.slice(-500)) && /Investor update/.test(log.slice(-500)), `no which-value question: ${log.slice(-500)}`)
      expect(/Nothing was changed yet/.test(log.slice(-500)), 'the question does not say nothing changed')
      expect((await slide2()) === before, 'slide 2 changed before I chose')
    })

    await s.check('choosing "Use 4.2 crore" writes that value on slide 2, never the other one', p, async () => {
      const use = panel().getByRole('button', { name: /^Use .*4\.2/ }).last()
      await use.click()
      await answered()
      await p.waitForFunction(() => [...document.querySelectorAll('[role=status]')].some((e) => /^Saved$/.test(e.textContent?.trim() ?? '')), null, { timeout: 25000 }).catch(() => {})
      const now = await slide2(); await dump()
      expect(/4\.2/.test(now) && !/3\.9/.test(now), `slide 2 after choosing: ${now.slice(0, 400)}; conversation end: ${(await panel().getByRole('log').innerText()).slice(-1500)}`)
    })
  } finally { await b.close() }
  return s.done()
}
