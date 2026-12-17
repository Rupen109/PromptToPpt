import { MORPH_TEMPLATES } from '@prompttoppt/theme/morph-templates'
import { previewSlides } from '@/lib/morph-demos'

/**
 * A Morph template's live-preview scenes, already composed (slides, theme, scene titles), made once at build time. The Morph pages used to send every template's scenes
 * inside the page itself (0.8 to 2.1 MB of HTML per family page: SEO keyword audit 2026-12-17, G5); now the page carries a still and the titles, and the browser fetches
 * this only when the preview is about to be used (components/morph/MorphPreviewLazy.tsx), the same way the template pages fetch /template-deck/<id>.
 */
export const dynamicParams = false
export const generateStaticParams = () => MORPH_TEMPLATES.map((t) => ({ id: t.id }))

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!MORPH_TEMPLATES.some((t) => t.id === id)) return new Response('Not found', { status: 404 })
  return Response.json(previewSlides(id), {
    headers: { 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400', 'X-Robots-Tag': 'noindex' },
  })
}
