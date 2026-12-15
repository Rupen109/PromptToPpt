import { eq } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { aiChatMessage, user } from '../db/schema.ts'
import { api, json, makeDeck, signUp } from '../test-utils.ts'
import { classify, groupKey } from './assist-review.ts'

/** The weekly Edit with AI review (docs/EDIT_WITH_AI_NEXT_FEATURES.md §3): admin only, classed by code, grouped, and no person, e-mail or deck in what it returns. */
describe('classing an answer', () => {
  it('done, partly done, nothing needed, refused, asked, failed; a translated answer is classed by its English original', () => {
    expect(classify('ai', { reply: 'Done — changed the colours.', applied: ['x'] })).toBe('done')
    expect(classify('ai', { reply: 'Partly done — 2 changes applied, but…' })).toBe('partial')
    expect(classify('ai', { reply: 'Nothing needed changing — it was already like that.' })).toBe('nothing')
    expect(classify('ai', { reply: "I couldn't do that — see the note below." })).toBe('refused')
    expect(classify('ai', { reply: 'Which colour would you like?' })).toBe('asked')
    expect(classify('ai', { reply: 'Go ahead?', options: [{}] })).toBe('asked')
    expect(classify('error', { text: 'The AI service is busy.' })).toBe('failed')
    expect(classify('ai', { reply: 'मैं यह नहीं कर सका', original: { reply: "I couldn't do that — see the note below." } })).toBe('refused')
    expect(groupKey('Make slide 3 "shorter"')).toBe(groupKey('make slide 7 shorter'))
  })
})

describe('the review route', () => {
  it('admin only; groups the unmet requests; returns no person, e-mail or deck', async () => {
    const u = await signUp('arv'); const { id } = await makeDeck(u.id, 2)
    const at = (m: number) => new Date(Date.now() - 60_000 * m)
    const msg = (role: string, body: Record<string, unknown>, m: number) => ({ id: nanoid(), presentationId: id, userId: u.id, role, body, createdAt: at(m) })
    await db.insert(aiChatMessage).values([
      msg('user', { role: 'user', text: 'add a video to slide 3' }, 10), msg('ai', { role: 'ai', reply: "I couldn't do that — see the note below.", applied: [], notes: ['Video is not supported'] }, 9),
      msg('user', { role: 'user', text: 'add a video to slide 5' }, 8), msg('ai', { role: 'ai', reply: "I couldn't do that — see the note below.", applied: [], notes: ['Video is not supported'] }, 7),
      msg('user', { role: 'user', text: 'make slide 2 shorter' }, 6), msg('ai', { role: 'ai', reply: 'Done — rewrote the text on slide 2.', applied: ['Rewrote the text on slide 2'], notes: [] }, 5),
    ])
    expect((await api(u.cookie, 'GET', '/admin/assist-review')).status).toBe(403)
    await db.update(user).set({ role: 'admin' }).where(eq(user.id, u.id))
    const r = (await json(await api(u.cookie, 'GET', '/admin/assist-review'))).data
    expect(r.totals.refused).toBeGreaterThanOrEqual(2); expect(r.totals.done).toBeGreaterThanOrEqual(1)
    const video = r.topUnmet.find((g: { key: string }) => g.key === 'add a video to slide #')
    expect(video.count).toBeGreaterThanOrEqual(2)
    const text = JSON.stringify(r)
    expect(text).not.toContain(u.id); expect(text).not.toContain(id); expect(text).not.toMatch(/@example\.com|@test/)
    const csv = await (await api(u.cookie, 'GET', '/admin/assist-review/csv')).text()
    expect(csv.split('\n')[0]).toBe('date,outcome,message,answer,note')
    expect(csv).toContain('add a video to slide 3')
  })
})
