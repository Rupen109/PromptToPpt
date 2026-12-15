import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '../lib/validate.ts'
import { resolveAccess } from '../collab/access.ts'
import { requireAuth, type AppEnv } from '../middleware/session.ts'
import { byUser, rateLimit } from '../middleware/rate-limit.ts'
import { NOTE_CHARS } from '../assistant/memory/notes.ts'
import { deleteNote, editNote, forgetAll, panelView, setPersonalMemory } from '../assistant/memory/store.ts'

/**
 * The AI panel's Memory (docs/ASSISTANT_MEMORY.md): what Edit with AI remembers for this person, on this deck and across all their decks. Each person sees and changes
 * only their own notes (a note of someone else answers as "not found"); a deck's notes need access to that deck (viewers too: the notes are theirs, not the deck's).
 */
export const assistantMemoryRoutes = new Hono<AppEnv>()
assistantMemoryRoutes.use('*', requireAuth)
const writes = rateLimit({ windowMs: 60_000, max: 60, key: byUser('assistant-memory') })
const notFound = (c: { json: (b: unknown, s: 404) => Response }) => c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Not found.' } }, 404)

assistantMemoryRoutes.get('/deck/:presentationId', async (c) => {
  const me = c.get('session')!.user.id
  if (!(await resolveAccess(c.req.param('presentationId'), me, 'view'))) return notFound(c)
  return c.json({ success: true, data: await panelView(me, c.req.param('presentationId')) })
})

/** "Forget all" for this deck (the personal notes stay) */
assistantMemoryRoutes.delete('/deck/:presentationId', writes, async (c) => {
  const me = c.get('session')!.user.id
  if (!(await resolveAccess(c.req.param('presentationId'), me, 'view'))) return notFound(c)
  return c.json({ success: true, data: { forgotten: await forgetAll(me, c.req.param('presentationId')) } })
})

/** "Forget all" for every deck (the personal notes) */
assistantMemoryRoutes.delete('/personal', writes, async (c) => {
  const me = c.get('session')!.user.id
  return c.json({ success: true, data: { forgotten: await forgetAll(me, null) } })
})

assistantMemoryRoutes.patch('/notes/:id', writes, zValidator('json', z.object({ text: z.string().max(NOTE_CHARS * 2) })), async (c) => {
  const me = c.get('session')!.user.id
  return (await editNote(me, c.req.param('id'), c.req.valid('json').text)) ? c.json({ success: true, data: { saved: true } }) : notFound(c)
})

assistantMemoryRoutes.delete('/notes/:id', writes, async (c) => {
  const me = c.get('session')!.user.id
  return (await deleteNote(me, c.req.param('id'))) ? c.json({ success: true, data: { deleted: true } }) : notFound(c)
})

/** the switch: remember notes across all decks (off = personal notes are neither used nor saved; they are kept until forgotten) */
assistantMemoryRoutes.put('/settings', writes, zValidator('json', z.object({ personal: z.boolean() })), async (c) => {
  const me = c.get('session')!.user.id
  await setPersonalMemory(me, c.req.valid('json').personal)
  return c.json({ success: true, data: { personal: c.req.valid('json').personal } })
})
