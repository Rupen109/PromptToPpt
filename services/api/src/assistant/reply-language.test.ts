import { describe, expect, it } from 'vitest'
import { checkedLine, replyLanguage, scriptLanguage } from './reply-language.ts'
import { api, json, makeDeck, rid, setPlan, signUp } from '../test-utils.ts'

/** Replies in the person's language (docs/EDIT_WITH_AI_NEXT_FEATURES.md §1). */
describe('which language to answer in', () => {
  it('the read step\'s language; else the script; English for English, Roman-script Hindi and languages we do not offer', () => {
    expect(replyLanguage('hi', 'स्लाइड 3 को छोटा करो')).toBe('hi')
    expect(replyLanguage('es', 'haz la diapositiva 3 más corta')).toBe('es')
    expect(replyLanguage(undefined, 'થીમ ડાર્ક કરો')).toBe('gu')
    expect(replyLanguage(undefined, 'スライド2を短くして')).toBe('ja')
    expect(replyLanguage(undefined, 'اجعل الشريحة الثالثة أقصر')).toBe('ar')
    expect(replyLanguage('en', 'slide 3 thoda chhota karo')).toBeNull()
    expect(replyLanguage('hi-Latn', 'slide 3 thoda chhota karo')).toBeNull()
    expect(replyLanguage(undefined, 'make slide 3 shorter')).toBeNull()
    expect(replyLanguage('xx', 'blah')).toBeNull()
    expect(scriptLanguage('make slide 2 shorter aur background blue kar do')).toBeNull()
  })
})

describe('a translated line keeps what must not change', () => {
  it('numbers, quoted words and web addresses kept = the translation; any lost = the English line', () => {
    expect(checkedLine('Done — changed the layout of slide 3.', 'हो गया — स्लाइड 3 का लेआउट बदला।')).toBe('हो गया — स्लाइड 3 का लेआउट बदला।')
    expect(checkedLine('Done — changed the layout of slide 3.', 'हो गया — स्लाइड का लेआउट बदला।')).toBe('Done — changed the layout of slide 3.')
    expect(checkedLine('Added "Q4 plan" to slide 2', 'Añadí "Plan Q4" a la diapositiva 2')).toBe('Added "Q4 plan" to slide 2')
    expect(checkedLine('Revenue 1,250', 'Ingresos 1250')).toBe('Ingresos 1250')
    expect(checkedLine('Done.', '')).toBe('Done.')
  })
})

describe('the translate endpoint', () => {
  it('signed in and on the deck only; translates each line (the mock marks the language); a line that lost its numbers comes back in English', async () => {
    const u = await signUp(`tr${rid()}`); await setPlan(u.id, 'pro')
    const { id } = await makeDeck(u.id, 3)
    const r = await json(await api(u.cookie, 'POST', `/presentations/${id}/ai-assist/translate`, { lang: 'hi', lines: ['Done — changed the layout of slide 3.', 'Moved slide 2 DROP_NUMBERS'] }))
    expect(r.data.lines[0]).toBe('[Hindi] Done — changed the layout of slide 3.')
    expect(r.data.lines[1]).toBe('Moved slide 2 DROP_NUMBERS')
    const stranger = await signUp(`tr${rid()}`)
    expect((await api(stranger.cookie, 'POST', `/presentations/${id}/ai-assist/translate`, { lang: 'hi', lines: ['x'] })).status).toBe(404)
    // English or a language we do not offer: the lines as they are, no model call
    expect((await json(await api(u.cookie, 'POST', `/presentations/${id}/ai-assist/translate`, { lang: 'en', lines: ['Done.'] }))).data).toEqual({ lines: ['Done.'], translated: false })
  })
})
