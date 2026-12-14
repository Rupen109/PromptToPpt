import { expect, launch, suite } from '../lib.mjs'
import { api, person, png } from '../kits-lib.mjs'

/**
 * Brand words in a NEW deck's request (owner QA 2026-12-13, docs/ATTACHMENTS_AND_BRAND_QA_FLOWS.md "Brand prompts"), with the REAL AI model: the look the request itself names
 * goes on the deck (its colours exactly, its fonts or the closest ones said, an attached logo), and what cannot be done is said in the deck's notes, never dropped.
 * Before: typed colours went through the topic palette maker (moved), named fonts and an attached logo were ignored without a word.
 * COSTS real AI: four short decks.
 */
export default async function () {
  const s = suite('155-brand-prompts-new-deck')
  const b = await launch()
  const P = await person(b, 'brandnew', 'gold'); await api.get(P, '/me/entitlements')
  const doc = async (id) => (await api.get(P, `/presentations/${id}`)).data.document
  const build = async (prompt, sourceIds = [], slideCount = 4, extra = {}) => {
    const a = await api.post(P, '/generation/analyze', { prompt, sourceIds })
    expect(a.status === 200, `analyze ${a.status} ${JSON.stringify(a.body?.error)}`)
    const r = await api.post(P, '/generation/jobs', { prompt, sourceIds, slideCount, analysis: a.data.analysis, idempotencyKey: `155-${Date.now()}-${Math.random()}`, ...extra })
    expect(r.status <= 201, `job ${r.status} ${JSON.stringify(r.body?.error)}`)
    let j = r.data
    for (let i = 0; i < 200 && !['completed', 'failed', 'cancelled'].includes(j.status); i++) { await new Promise((res) => setTimeout(res, 3000)); j = (await api.get(P, `/generation/jobs/${j.id}`)).data }
    expect(j.status === 'completed', `job ended ${j.status} ${j.error ?? ''}`)
    return { analysis: a.data.analysis, job: j, doc: await doc(j.presentationId), notes: (j.quality?.notes ?? []).join(' ') }
  }
  try {
    await s.check('N1 REAL AI: "… in our brand colours #0A2540 and #635BFF, with the font Montserrat" → those colours exactly (main colour where readable), Montserrat, both said', null, async () => {
      const r = await build('A 4-slide overview of Northwind Payments for new staff, in our brand colours #0A2540 and #635BFF, with the font Montserrat.')
      const c = JSON.stringify(r.doc.theme.colors).toUpperCase()
      expect(c.includes('#635BFF') && (c.includes('#0A2540') || /Used your colours #0A2540/.test(r.notes)), `colours ${JSON.stringify(r.doc.theme.colors)} · analysis ${JSON.stringify(r.analysis.ownColors)}`)
      expect(r.doc.theme.fonts.heading === 'Montserrat', `fonts ${JSON.stringify(r.doc.theme.fonts)}`)
      expect(/Used your colours/.test(r.notes) && /Montserrat/.test(r.notes), `notes: ${r.notes}`)
    })
    await s.check('N2 REAL AI: a font we do not have ("Circular Std") → the closest one we have, and that is said', null, async () => {
      const r = await build('A 4-slide team update for our design studio. Use our brand font Circular Std.')
      expect(r.doc.theme.fonts.heading === 'Inter', `fonts ${JSON.stringify(r.doc.theme.fonts)} · analysis ${JSON.stringify(r.analysis.ownFonts)}`)
      expect(/don't have the font "Circular Std"/.test(r.notes), `notes: ${r.notes}`)
    })
    await s.check('N3 REAL AI: a brand NAMED without an address ("in the Coca-Cola brand") → no address guessed, and the note asks for it', null, async () => {
      const r = await build('A 4-slide summer campaign plan for a soft drink, in the Coca-Cola brand.')
      expect(!r.doc.theme.brand?.logo, 'a logo appeared from nowhere')
      expect(/give its website address/.test(r.notes), `notes: ${r.notes} · analysis lookBrand=${r.analysis.lookBrand} lookSite=${r.analysis.lookSite}`)
    })
    await s.check('N4 REAL AI: a picture attached + "this is our logo" → it is the logo on every slide, said', null, async () => {
      const up = await api.upload(P, '/sources/image', { name: 'northwind-logo.png', mimeType: 'image/png', buffer: png(480, 160, { rgba: [23, 190, 187, 255] }) })
      expect(up.status === 201 || up.status === 200, `upload ${up.status} ${JSON.stringify(up.body?.error)}`)
      const r = await build('A 4-slide welcome deck for new Northwind staff. The attached picture is our company logo, put it on the slides.', [up.data.id])
      expect(!!r.doc.theme.brand?.logo?.src, `no logo · uses ${JSON.stringify(r.analysis.attachmentUses)}`)
      expect(/as the logo on every slide/.test(r.notes), `notes: ${r.notes}`)
    })
    await s.check('N5 REAL AI: a new deck built in a saved kit with a LOOK (dark, 12 px corners) is dark with those corners (owner 2026-12-13)', null, async () => {
      const k = await api.post(P, '/brand/kits', { name: 'Night Kit', primary: '#FF6363', accent: '#5E5CE6', lookMode: 'dark', lookRadius: 12 })
      expect(k.status === 201, `kit ${k.status} ${JSON.stringify(k.body?.error)}`)
      const r = await build('A 4-slide product update for our launcher app.', [], 4, { brandKitId: k.data.id })
      const t = r.doc.theme
      const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] }
      expect(t.radius === 12, `radius ${t.radius}`)
      expect(lum(t.colors.background) < 90, `background ${t.colors.background} is not dark`)
    })
  } finally {
    await b.close()
  }
  return s.done()
}
