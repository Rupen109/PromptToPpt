import { describe, expect, it } from 'vitest'
import { api, json, makeDeck, setPlan, signUp } from '../test-utils.ts'

describe('the saved conversation keeps the button of a long job (a refresh does not lose it)', () => {
  it('a message with its continuation is saved and read back whole', async () => {
    const u = await signUp('chatc'); await setPlan(u.id, 'pro')
    const { id } = await makeDeck(u.id, 2)
    const continuation = { finished: false, part: 1, parts: 5, total: 25, done: 5, remaining: 20, charts: 0, tables: 5, title: 'Report', label: 'Part 2 – Add more tables', reply: 'Continue with part 2', confirm: { kind: 'proceed', tasks: [{ family: 'visual', targets: [], values: { make: ['table'], all: true, from: 'sources', sourceId: 'abc' } }], later: [] } }
    expect((await api(u.cookie, 'POST', `/presentations/${id}/chat`, { messages: [{ role: 'user', text: 'add all tables' }, { role: 'ai', reply: 'Done', applied: [], notes: [], credits: 2, continuation }] })).status).toBe(200)
    const back = (await json(await api(u.cookie, 'GET', `/presentations/${id}/chat`))).data
    expect(back[1].continuation).toEqual(continuation)
  })
})
