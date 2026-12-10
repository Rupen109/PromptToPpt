import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { WRITE_TRIES } from './desk.ts'
import { isTime, POST_AT_UTC_MINUTES } from './schedule.ts'
import { NEWS_SOURCES } from './sources.ts'
import { problemWith, type NewsOutput } from './write.ts'

/**
 * /how-we-write-the-news (apps/web/app/how-we-write-the-news/page.tsx) tells readers exactly how the news desk works. Its names and numbers are kept equal to the code here: change the
 * desk and this fails until the page says the new thing.
 */
const PAGE = readFileSync(new URL('../../../../apps/web/app/how-we-write-the-news/page.tsx', import.meta.url), 'utf8')
const SIX: Record<number, string> = { 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight' }

describe('the page that says how the news is made', () => {
  it('names the sources the desk really reads', () => {
    for (const s of NEWS_SOURCES) expect(PAGE, s.name).toContain(s.name)
  })

  it('says the day\'s item goes out from 8:00 am India time, which is when the desk starts', () => {
    expect(PAGE).toContain('from 8:00 am India time')
    expect(POST_AT_UTC_MINUTES).toBe(2 * 60 + 30) // 8:00 am in India (UTC+5:30) is 02:30 UTC
    expect(isTime(new Date('2026-12-09T02:29:00Z'))).toBe(false)
    expect(isTime(new Date('2026-12-09T02:30:00Z'))).toBe(true)
  })

  it('says how many stories are tried before giving up', () => {
    expect(SIX[WRITE_TRIES], `WRITE_TRIES is ${WRITE_TRIES}`).toBeDefined()
    expect(PAGE).toContain(`up to ${SIX[WRITE_TRIES]} stories`)
  })

  it('says a run of more than five copied words is refused (and five is not)', () => {
    expect(PAGE).toContain('never copy a phrase of more than five words')
    expect(PAGE).toContain('copies more than five words in a row')
    const src = { title: 'Realta Fusion clears a key heat threshold on the road to a power plant', excerpt: 'Heat is everything in fusion power, and Realta Fusion recently hit a milestone that will make hotter temperatures easier to attain. the quick brown fox jumps over lazy dogs' }
    const good: NewsOutput = {
      headline: 'Fusion startup reaches a temperature milestone for its reactor',
      summary: 'Realta Fusion says it has passed a temperature mark that matters for fusion, a step its team believes makes higher temperatures easier to reach later. The report is brief, so details such as the exact figures are left out.',
      keyPoints: ['Realta Fusion reached a new temperature milestone.', 'The company says higher temperatures should now be easier to reach.', 'The report gives few technical details.'],
      background: [
        'Fusion power tries to release energy by forcing light atomic nuclei together, the same process that powers the sun. To make that happen on Earth, the fuel has to be heated until it becomes a plasma, a gas so hot that its atoms are torn apart into charged particles.',
        'Heat matters because nuclei repel each other, and only very fast ones get close enough to fuse. That is why researchers measure progress by how hot and how stable they can keep the plasma, and why every step up in temperature is closely watched.',
        'Holding such a plasma is its own difficulty. No material wall can touch it, so most designs use strong magnetic fields to keep it away from the container. Each design trades simplicity, cost and stability differently, which is why several very different approaches are tried.',
      ],
      terms: [{ term: 'Plasma', meaning: 'A very hot, electrically charged gas in which atoms have lost their electrons, the state in which fusion fuel has to be held.' }],
      why: '',
      tags: ['fusion', 'energy'],
    }
    expect(problemWith(good, src)).toBeNull()
    expect(problemWith({ ...good, summary: `${good.summary} Some say quick brown fox jumps over lazy.` }, src)).toMatch(/copies more than five words/)
    expect(problemWith({ ...good, summary: `${good.summary} Some say quick brown fox jumps over.` }, src)).toBeNull()
  })
})
