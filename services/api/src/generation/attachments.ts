import { applyBrandToTheme } from '@prompttoppt/theme'
import type { PromptAnalysis, Theme } from '@prompttoppt/validation'
import { readSiteBrandForAssist, type SiteBrand } from '../assistant/site-brand.ts'
import { addressIsInMessage, loadAttachmentItems, resolveAttachmentUses, type AttachmentItem } from '../attachments/roles.ts'
import { getEntitlements } from '../billing/entitlements.ts'
import { picturePalette } from '../brand/picture-palette.ts'
import { brandAllowed } from '../brand/kits.ts'
import { pictureBytes } from '../media/cutout-picture.ts'
import type { OwnPicture } from '../pictures/pick.ts'

/**
 * What a NEW deck does with its attachments (docs/ATTACHMENTS_AND_BRAND_QA_FLOWS.md), worked out once per job and kept in its checkpoint (a retry never repeats it):
 *  - the person's own photos to show: handed to the picture step BEFORE any stock search (pictures/pick.ts), and told to the outline so it plans picture slides for them;
 *  - a look: a picture's colours (read from its pixels: brand/picture-palette.ts), or a website's brand (colours, fonts, logo, light/dark, corners: the same reader as the Brand tab);
 *  - plain notes for the person: what was used, what could not be, and why.
 * No model is called here: the uses come from the analysis (attachments/roles.ts checks them).
 */
export interface DeckAttachments {
  own: OwnPicture[]
  /** a look taken from a picture: its colours and light/dark */
  picture?: { title: string; primary: string; accent: string; mode: 'light' | 'dark' } | undefined
  /** a look taken from a website */
  site?: { host: string; name: string | null; primary: string | null; accent: string | null; heading: string | null; body: string | null; logo: { url: string; aspect: number } | null; mode: 'light' | 'dark' | null; radius: number | null } | undefined
  notes: string[]
}

export interface PrepareDeps {
  items?: (userId: string, ids: string[]) => Promise<AttachmentItem[]>
  bytes?: (userId: string, url: string) => Promise<Uint8Array | null>
  site?: (userId: string, url: string) => Promise<{ ok: true; brand: SiteBrand } | { ok: false; say: string }>
  brandAllowed?: (userId: string) => Promise<boolean>
}

const firstWords = (t: string, n = 160) => t.replace(/\[[^\]\n]{0,40}\]\s*/g, '').replace(/\s+/g, ' ').trim().slice(0, n)

export async function prepareAttachments(userId: string, prompt: string, analysis: Pick<PromptAnalysis, 'attachmentUses' | 'lookSite'>, sourceIds: string[], texts: Map<string, string>, deps: PrepareDeps = {}): Promise<DeckAttachments> {
  const items = await (deps.items ?? loadAttachmentItems)(userId, sourceIds)
  const plan = resolveAttachmentUses(analysis.attachmentUses, items)
  const notes = [...plan.notes]
  // own photos: described by their title and the first words the picture reader wrote, so each lands on the slide its subject belongs to
  const own = plan.show.map((i) => ({ url: i.url!, alt: `${i.title}. ${firstWords(texts.get(i.id) ?? '')}`.slice(0, 220) }))
  const out: DeckAttachments = { own, notes }

  // a website's brand: one named in the request (checked to be really there, never a guessed address) or a link attached for its look
  const linked = plan.look.find((i) => i.type === 'url' && i.url)
  const named = analysis.lookSite && addressIsInMessage(analysis.lookSite, prompt) ? analysis.lookSite : null
  const site = linked?.url ?? named
  if (site) {
    const allowed = await (deps.brandAllowed ?? (async (u) => brandAllowed(await getEntitlements(u))))(userId)
    if (!allowed) notes.push('Building a presentation in a website\'s brand is on the Gold and Premium plans, so this one uses colours chosen for its topic.')
    else {
      const r = await (deps.site ?? readSiteBrandForAssist)(userId, site)
      if (!r.ok) notes.push(r.say)
      else {
        const b = r.brand
        out.site = { host: b.host, name: b.name, primary: b.primary, accent: b.accent, heading: b.heading?.family ?? null, body: b.body?.family ?? null, logo: b.logo, mode: b.look?.mode ?? null, radius: b.look?.radius ?? null }
        const got = [b.primary ? 'colours' : '', b.heading || b.body ? 'fonts' : '', b.logo ? 'logo' : '', b.look?.mode ? `${b.look.mode} look` : ''].filter(Boolean)
        notes.push(got.length ? `Built in the brand of ${b.host}: its ${got.join(', ').replace(/, ([^,]*)$/, ' and $1')}. Slide layouts cannot come from a website: to use your own layouts, attach a PowerPoint and choose "Use its design too".` : `I could not find brand colours, fonts or a logo on ${b.host}, so the deck uses colours chosen for its topic.`)
        for (const f of [b.heading, b.body]) if (f && !f.exact) notes.push(`${b.host} uses "${f.original}", which I do not have, so I used the closest one, "${f.family}".`)
        if (b.primary && b.accentDerived) notes.push(`${b.host} has only one brand colour, so I made the second colour from it.`)
        if (b.confidence === 'low') notes.push(`${b.host} shows few brand signals on its page (many sites draw themselves with scripts), so please check the colours.`)
      }
    }
  }

  // a picture's colours (a website, when both are asked, decides the colours: it is the brand)
  const pic = plan.look.find((i) => i.type === 'image' && i.url)
  if (pic && !out.site?.primary) {
    const bytes = await (deps.bytes ?? pictureBytes)(userId, pic.url!)
    const p = bytes ? await picturePalette(bytes) : null
    if (!p) notes.push(`I could not read the colours of ${pic.title}, so the deck uses colours chosen for its topic.`)
    else if (!p.primary) notes.push(`${pic.title} has no colours to take (it is black and white), so the deck keeps colours chosen for its topic, ${p.mode === 'dark' ? 'dark' : 'light'} like the picture.`)
    else { out.picture = { title: pic.title, primary: p.primary, accent: p.accent!, mode: p.mode }; notes.push(`Took the colours from ${pic.title}: ${p.primary} and ${p.accent}${p.accentDerived ? ' (it has one colour family, so the second is a lighter or darker shade of it)' : ''}.`) }
  }
  // a PowerPoint's or PDF's design comes through "Use a file's design" (the create screen does it when asked in words); a job that still carries one here could not use it
  const file = plan.look.find((i) => i.type === 'pptx' || i.type === 'pdf')
  if (file) notes.push(`To build in the design of ${file.title}, choose "Use its design too" on the file before you create the presentation; this one used its words only.`)
  return out
}

/** the analysis the DESIGN step sees: a look from an attachment replaces the topic's colours, and its light/dark applies unless the person asked for one themselves */
export function analysisWithLook(a: PromptAnalysis, att: DeckAttachments | undefined): PromptAnalysis {
  if (!att) return a
  const asked = a.lightMode || a.darkMode
  const look = att.site?.primary && att.site.accent ? { primary: att.site.primary, accent: att.site.accent, mode: att.site.mode } : att.picture ? { primary: att.picture.primary, accent: att.picture.accent, mode: att.picture.mode } : att.site?.mode ? { mode: att.site.mode } : null
  if (!look) return a
  return {
    ...a,
    ...('primary' in look && look.primary ? { palette: { primary: look.primary, accent: look.accent } } : {}),
    ...(!asked && look.mode ? { lightMode: look.mode === 'light' ? true : undefined, darkMode: look.mode === 'dark' ? true : undefined } : {}),
  }
}

/** the light or dark look the template should already have (a site's or picture's), so a design made for it is preferred over recolouring one made for the other */
export const preferredMode = (a: PromptAnalysis, att: DeckAttachments | undefined): 'light' | 'dark' | undefined =>
  a.lightMode || a.darkMode ? undefined : (att?.site?.mode ?? att?.picture?.mode ?? undefined)

/** a website's colours (the brand's own main colour wherever it stays readable, as for a brand kit), fonts, logo and corner roundness on the deck's theme (light/dark is already set through analysisWithLook) */
export function themeWithSite(theme: Theme, site: NonNullable<DeckAttachments['site']>): Theme {
  const t = applyBrandToTheme(theme, { primary: site.primary, accent: site.accent, headingFont: site.heading ?? theme.fonts.heading, bodyFont: site.body ?? theme.fonts.body, name: site.name, logo: site.logo }, { colors: !!(site.primary && site.accent), fonts: !!(site.heading || site.body), logo: !!site.logo })
  return site.radius === null ? t : { ...t, radius: Math.max(0, Math.min(40, Math.round(site.radius))) }
}

const listNumbers = (ns: number[]) => (ns.length === 1 ? `slide ${ns[0]}` : `slides ${ns.slice(0, -1).join(', ')} and ${ns.at(-1)}`)
const titleOf = (o: OwnPicture) => o.alt.split('. ')[0] ?? o.alt
/** what happened to the person's own photos, in plain words: where each went, and which found no place (a deck with fewer picture places than photos). Pure (tested). */
export function ownPictureNotes(own: OwnPicture[], placedOn: Map<string, number[]>, where?: string): string[] {
  if (!own.length) return []
  const used = own.filter((o) => placedOn.get(o.url)?.length)
  const left = own.filter((o) => !placedOn.get(o.url)?.length)
  const out: string[] = []
  if (used.length) {
    const slides = [...new Set(used.flatMap((o) => placedOn.get(o.url)!))].sort((a, b) => a - b)
    out.push(`Used your ${used.length === 1 ? 'photo' : `${used.length} photos`} on ${where ?? listNumbers(slides)}.`)
  }
  if (left.length) out.push(`${left.length === own.length ? (own.length === 1 ? 'Your photo' : 'Your photos') : `${left.length} of your photos`} found no place for a picture in this deck (${left.map(titleOf).join(', ')}). Add ${left.length === 1 ? 'it' : 'them'} from Media → My uploads, or ask Edit with AI to put ${left.length === 1 ? 'it' : 'them'} on a slide.`)
  return out
}
