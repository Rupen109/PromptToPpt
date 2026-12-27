import { z } from 'zod'
import { onceFor } from '../../assistant/operations.ts'
import { copyDeck } from '../../decks/copy.ts'
import { ownLatest } from '../../decks/read.ts'
import { endLink, expired, linkView, makeLink, protectLink, type ExpiryDays } from '../../decks/share.ts'
import { DOWNLOAD_MINUTES, downloadUrl, mayDownload } from '../download.ts'
import { requestIdFor } from '../request-id.ts'
import { ToolRefusal, deckId, editorUrl, notFound, openDeck, tool } from '../tool.ts'

export const downloadPresentation = tool({
  title: 'Download as PowerPoint or PDF',
  description: `Gives a link that downloads one presentation as an editable PowerPoint (.pptx) file or as a PDF. Give the link to the person to open; do not fetch it yourself. A PowerPoint link works for ${DOWNLOAD_MINUTES} minutes (ask again for a new one); a PDF link opens the presentation in SlidesDone, which makes the PDF in their browser.`,
  input: z.object({ presentationId: deckId, format: z.enum(['pptx', 'pdf']).default('pptx') }),
  output: z.object({ title: z.string(), format: z.enum(['pptx', 'pdf']), downloadUrl: z.string(), expiresAt: z.string().optional() }),
  changes: 'nothing', repeatable: true,
  run: async ({ presentationId, format }, caller) => {
    const deck = await mayDownload(presentationId, caller.userId, format)
    if (!deck) throw notFound()
    if (format === 'pdf') return { title: deck.title, format, downloadUrl: `${editorUrl(presentationId)}?open=pdf` }
    const { url, expiresAt } = downloadUrl(presentationId, caller.clientId)
    return { title: deck.title, format, downloadUrl: url, expiresAt: expiresAt.toISOString() }
  },
})

export const copyPresentation = tool({
  title: 'Copy a presentation',
  description: "Makes an exact copy of one of the person's presentations as a new one; the original is not touched. Use it when they want a second version to change.",
  input: z.object({ presentationId: deckId, title: z.string().trim().min(1).max(200).optional().describe('Left out: "Copy of" and the title it has') }),
  output: z.object({ id: z.string(), title: z.string(), slides: z.number().int(), url: z.string() }),
  changes: 'adds', repeatable: true,
  run: async (input, { userId, clientId }) => {
    // (the revision is part of the request: a copy asked for again after the original changed is a new copy)
    const { revision } = await openDeck(input.presentationId, userId)
    const r = await onceFor(userId, requestIdFor(clientId, 'copy_presentation', input, revision), async () => {
      const made = await copyDeck(input.presentationId, userId, input.title)
      if (typeof made === 'string') throw notFound()
      return made
    }, async (made) => (await ownLatest(made.id, userId)) !== 'missing')
    if (r.state === 'running') throw new ToolRefusal('This copy is still being made. Call copy_presentation again with the same input in a few seconds.')
    return { ...r.answer, url: editorUrl(r.answer.id) }
  },
})

const days = z.union([z.literal(1), z.literal(7), z.literal(30), z.literal(90)])
export const sharePresentation = tool({
  title: 'Share with a link',
  description: "Gives a view-only link to one of the person's presentations, and makes it when there is none yet. ANYONE who has the link can see the presentation, without signing in; nobody can change it. Use it only when the person asked to share it. It works until it is turned off with stop_sharing.",
  input: z.object({ presentationId: deckId, expiresInDays: days.optional().describe('Only when the person wants the link to end by itself; also changes when an existing link ends') }),
  output: z.object({ title: z.string(), shareUrl: z.string(), expiresAt: z.string().nullable(), needsPassword: z.boolean().describe('The person set a password in SlidesDone; they must give it to viewers themselves'), asksEmail: z.boolean().describe('Visitors must type their email address before it opens; the person sees the addresses in SlidesDone (Share, See analytics)') }),
  changes: 'adds', repeatable: true, public: true,
  run: async ({ presentationId, expiresInDays }, { userId }) => {
    const { doc } = await openDeck(presentationId, userId)
    const { link, made } = await makeLink(presentationId, userId, { expiresInDays: expiresInDays as ExpiryDays | undefined })
    const now = !made && expiresInDays ? ((await protectLink(presentationId, userId, { expiresInDays: expiresInDays as ExpiryDays })) ?? link) : link
    if (expired(now)) throw new ToolRefusal('This presentation has a share link whose time is over. Ask the person: either stop_sharing and then share_presentation makes a new address, or they can extend the old one in SlidesDone (Share).')
    const v = linkView(now)
    return { title: doc.title, shareUrl: v.url!, expiresAt: v.expiresAt, needsPassword: v.hasPassword, asksEmail: v.asksEmail }
  },
})

export const stopSharing = tool({
  title: 'Turn the share link off',
  description: 'Turns off the view-only link of one presentation: everyone who has it loses access at once, and sharing again makes a different address. People the person invited by e-mail keep their access. Use it only when the person asks.',
  input: z.object({ presentationId: deckId }),
  output: z.object({ title: z.string(), wasShared: z.boolean() }),
  changes: 'replaces', repeatable: true, public: true,
  run: async ({ presentationId }, { userId }) => {
    const { doc } = await openDeck(presentationId, userId)
    return { title: doc.title, wasShared: await endLink(presentationId, userId) }
  },
})
