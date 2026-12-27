import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { languageFitsTemplates } from './morph-match.ts'

/**
 * The quotable answer on /morph-animation-templates ("Can AI make a PowerPoint Morph presentation?", GEO analysis 2026-12-11) states how languages are handled.
 * It must stay what the matcher does: Latin-script languages get the designed templates, others (Hindi, Arabic) a custom deck.
 */
const page = readFileSync(new URL('../../../../apps/web/app/morph-animation-templates/page.tsx', import.meta.url), 'utf8')

describe('the Morph page answer says what the Morph matcher does', () => {
  it('Latin-alphabet languages use the designed templates; Hindi and Arabic get a custom deck', () => {
    for (const code of ['en', 'es', 'fr']) expect(languageFitsTemplates(code), code).toBe(true)
    for (const code of ['hi', 'ar']) expect(languageFitsTemplates(code), code).toBe(false)
    expect(page).toContain('languages written in the Latin alphabet, such as English, Spanish or French; for other languages, such as Hindi or Arabic')
    expect(page).toContain('builds a custom Morph deck in fonts made for that script')
  })
  it('the numbers come from data, never typed in', () => {
    // (the sentence is one template string, so the website translator gets it whole: the counts are ${…} values inside it)
    expect(page).toContain('${MORPH_TEMPLATES.length} designed Morph templates in ${MORPH_CATEGORIES.length} families')
    expect(page).toContain('morphPlansPhrase(plans.plans)')
    expect(page).not.toMatch(/\(\d+ AI-built Morph decks/)
  })
})
