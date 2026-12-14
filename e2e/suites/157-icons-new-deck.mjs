import { expect, launch, suite } from '../lib.mjs'
import { api, person } from '../kits-lib.mjs'

/**
 * New decks "with icons" (docs/ICONS.md), with the REAL AI model: the analysis reads the icons asked for (line, 3D), code picks one for each point of every slide that has points
 * (no extra AI call), and the notes say where they are and which slides had no room. COSTS real AI: two short decks.
 */
export default async function () {
  const s = suite('157-icons-new-deck')
  const b = await launch()
  const P = await person(b, 'iconsnew', 'gold'); await api.get(P, '/me/entitlements')
  const build = async (prompt) => {
    const a = await api.post(P, '/generation/analyze', { prompt, sourceIds: [] })
    expect(a.status === 200, `analyze ${a.status} ${JSON.stringify(a.body?.error)}`)
    const r = await api.post(P, '/generation/jobs', { prompt, sourceIds: [], slideCount: 5, analysis: a.data.analysis, idempotencyKey: `157-${Date.now()}-${Math.random()}` })
    expect(r.status <= 201, `job ${r.status} ${JSON.stringify(r.body?.error)}`)
    let j = r.data
    for (let i = 0; i < 200 && !['completed', 'failed', 'cancelled'].includes(j.status); i++) { await new Promise((res) => setTimeout(res, 3000)); j = (await api.get(P, `/generation/jobs/${j.id}`)).data }
    expect(j.status === 'completed', `job ended ${j.status} ${j.error ?? ''}`)
    const doc = (await api.get(P, `/presentations/${j.presentationId}`)).data.document
    return { analysis: a.data.analysis, doc, notes: (j.quality?.notes ?? []).join(' ') }
  }
  const iconsOf = (sl) => sl.elements.filter((e) => e.type === 'icon')
  try {
    await s.check('N1 REAL AI: "… with icons" → line icons only where they help (at most half the slides, each all or none), and the notes say where', null, async () => {
      const r = await build('A 5-slide onboarding deck for new customers of a bookkeeping app, with icons.')
      expect(r.analysis.icons === 'line', `analysis icons=${r.analysis.icons}`)
      const marked = r.doc.slides.filter((sl) => (sl.content?.icons?.items ?? []).some(Boolean))
      expect(marked.length >= 1, 'no slide asked for icons')
      for (const sl of marked) { const want = sl.content.icons.items.filter(Boolean).length, got = iconsOf(sl).length; expect(got === 0 || got >= want, `slide with ${got} of ${want} icons`) }
      expect(r.doc.slides.some((sl) => iconsOf(sl).length && iconsOf(sl).every((e) => e.kind === 'line')), 'no line icons drawn')
      expect(/Put icons on the points of slide/.test(r.notes), `notes: ${r.notes}`)
      // only where icons help, never every slide (owner 2026-12-14): at most half of the deck, never the cover or the closing slide
      const withIcons = r.doc.slides.filter((sl) => iconsOf(sl).length)
      expect(withIcons.length <= Math.max(1, Math.floor(r.doc.slides.length / 2)), `${withIcons.length} of ${r.doc.slides.length} slides have icons`)
      expect(!iconsOf(r.doc.slides[0]).length && !iconsOf(r.doc.slides.at(-1)).length, 'icons on the cover or the closing slide')
    })
    await s.check('N2 REAL AI: "… with 3D icons" → 3D icons (our own pictures), said', null, async () => {
      const r = await build('A 5-slide product launch plan for a fitness app, with 3D icons on each point.')
      expect(r.analysis.icons === '3d', `analysis icons=${r.analysis.icons}`)
      const all = r.doc.slides.flatMap(iconsOf)
      expect(all.length >= 2 && all.some((e) => e.kind === '3d' && /\/icons3d\//.test(e.src ?? '')), `icons ${JSON.stringify(all.map((e) => [e.kind, e.name]))}`)
      expect(/3D icons on the points|no room/.test(r.notes), `notes: ${r.notes}`)
    })
  } finally {
    await b.close()
  }
  return s.done()
}
