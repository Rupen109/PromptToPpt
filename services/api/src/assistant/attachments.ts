import { resolveAttachmentUses, type AttachmentItem } from '../attachments/roles.ts'
import type { Intent, Task } from './understand.ts'

/**
 * WHAT THE PERSON SENT WITH THIS MESSAGE, turned into the tasks that use it (docs/ATTACHMENTS_AND_BRAND_QA_FLOWS.md). The model said what each attachment is for
 * (attachments/roles.ts checks it and decides from facts where it said nothing); the TARGET is decided here, in code, from that answer, never from the words:
 *  - pictures to show → the picture task places THOSE pictures (values.attached); with no picture task, one is added (on the slide a task adds, else the slide on screen, else the deck)
 *  - a picture to take the look from → the palette task takes its colours from the pixels (values.fromPicture); a link → the brand task reads that site
 *  - a picture that is the logo → the brand task uses it (values.logoFrom)
 *  - a picture of a slide whose layout to copy → the copy_design task lays the slides out like it (values.attached); with none, one is added for the slide on screen
 * A PowerPoint's or PDF's design cannot be put on an open deck from the chat: that is said, with where it is done.
 */
export function applyAttachmentUses(intent: Intent, items: AttachmentItem[]): { intent: Intent; notes: string[] } {
  if (intent.kind !== 'edit' || !items.length) return { intent, notes: [] }
  const plan = resolveAttachmentUses(intent.attachments, items)
  // a message that asks to COPY A DESIGN ("make slide 7 look like this") is about the attached picture's layout: a kept picture the model gave no use for is that design,
  // never a photo to put on the slide on screen (full QA 2026-12-18: a product photo landed on slide 1 while slide 7 was refused as "not a slide")
  if (!plan.design && intent.tasks.some((t) => t.family === 'copy_design')) {
    const unsaid = items.filter((i) => i.type === 'image' && !!i.url && !(intent.attachments ?? []).some((u) => u.ref.trim().toUpperCase() === i.ref))
    if (unsaid.length === 1) { plan.design = unsaid[0]!; plan.show = plan.show.filter((i) => i !== plan.design) }
  }
  const notes = [...plan.notes]
  let tasks: Task[] = intent.tasks.map((t) => ({ ...t, targets: [...t.targets], values: { ...(t.values as Record<string, unknown>) } }))
  const isPlacing = (t: Task) => t.family === 'picture' && !(t.values as { remove?: boolean }).remove && !(t.values as { cutout?: boolean }).cutout
  const lookPicture = plan.look.find((i) => i.type === 'image')
  const lookSite = plan.look.find((i) => i.type === 'url' && i.url)
  const lookFile = plan.look.find((i) => i.type === 'pptx' || i.type === 'pdf')

  // a brand task the model aimed at an attached picture as the "logo" when the person wanted its LOOK: it is a palette task
  if (lookPicture && !plan.logo) tasks = tasks.map((t) => (t.family === 'brand' && (t.values as { logoFile?: string }).logoFile ? { ...t, family: 'palette', targets: [], values: { fromPicture: lookPicture.id } } : t))

  if (plan.show.length) {
    const ids = plan.show.map((i) => i.id)
    // the model may split "use these images" into one picture task per slide: they become ONE task that places all the pictures over all those slides (no stock search, no plan to confirm)
    const placing = tasks.filter(isPlacing)
    const first = placing[0]
    if (first) {
      const targets = placing.flatMap((t) => t.targets)
      first.targets = targets.filter((r, k) => targets.findIndex((x) => JSON.stringify(x) === JSON.stringify(r)) === k)
      first.values = { ...(first.values as Record<string, unknown>), attached: ids, replace: undefined, source: 'photo' }
      tasks = tasks.filter((t) => t === first || !isPlacing(t))
    }
    else {
      const adds = tasks.findIndex((t) => t.family === 'add_slide')
      tasks.push({ family: 'picture', targets: adds >= 0 ? [{ by: 'added_by_task', task: adds }] : ids.length === 1 ? [{ by: 'current' }] : [{ by: 'all' }], values: { attached: ids, source: 'photo', placement: 'floating' }, phrase: 'your pictures' } as Task)
    }
  }
  if (lookPicture) {
    const pal = tasks.find((t) => t.family === 'palette')
    if (pal) pal.values = { ...(pal.values as Record<string, unknown>), fromPicture: lookPicture.id, primary: undefined, accent: undefined, background: undefined }
    else tasks.push({ family: 'palette', targets: [], values: { fromPicture: lookPicture.id }, phrase: 'colours from your picture' } as Task)
  }
  if (lookSite && !tasks.some((t) => t.family === 'brand' && (t.values as { site?: string }).site)) tasks.push({ family: 'brand', targets: [], values: { site: lookSite.url, colors: true, fonts: true, logo: true }, phrase: 'brand of the linked site' } as Task)
  if (plan.logo) {
    const br = tasks.find((t) => t.family === 'brand' && !(t.values as { site?: string }).site)
    if (br) br.values = { ...(br.values as Record<string, unknown>), logoFrom: plan.logo.id }
    else tasks.push({ family: 'brand', targets: [], values: { logoFrom: plan.logo.id, colors: true, fonts: false, logo: true }, phrase: 'your logo' } as Task)
  }
  if (plan.design) {
    // "make slide 3 look like this" is sometimes planned as a layout change of slide 3 with no layout of its own: with a picture of a slide to copy, that change IS the copy
    // (a layout cannot be read from a picture by the layout task), on the same slides. A layout the person named, or "like slide N", stays a layout task.
    if (!tasks.some((t) => t.family === 'copy_design')) {
      const k = tasks.findIndex((t) => t.family === 'layout' && !(t.values as { layout?: string }).layout && (t.values as { like?: number }).like === undefined)
      if (k >= 0) tasks[k] = { ...tasks[k]!, family: 'copy_design', values: {} } as Task
    }
    const copy = tasks.find((t) => t.family === 'copy_design')
    if (copy) copy.values = { ...(copy.values as Record<string, unknown>), attached: plan.design.id }
    else tasks.push({ family: 'copy_design', targets: [{ by: 'current' }], values: { attached: plan.design.id }, phrase: 'the design of your picture' } as Task)
    // the picture is the design to copy, never also a photo to place
    tasks = tasks.filter((t) => !(t.family === 'picture' && ((t.values as { attached?: string[] }).attached ?? []).every((x) => x === plan.design!.id) && (t.values as { attached?: string[] }).attached?.length))
  }
  if (lookFile) notes.push(`I can't put the design of ${lookFile.title} on this presentation from the chat. To use it, start a new presentation from the Home screen with the file attached and choose "Use its design too".`)
  return { intent: { ...intent, tasks }, notes }
}
