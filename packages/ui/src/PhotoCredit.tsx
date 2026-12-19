import type { CSSProperties } from 'react'
import type { PhotoCredit } from '@prompttoppt/validation'

/**
 * The credit a stock photo carries wherever it is shown (Unsplash API terms, section 9): "Photo by <photographer, linked to their profile> on <Unsplash, linked>", links tagged
 * with our UTM parameters. Credits saved before the photographer's profile link was kept have only the sentence and the photo's page: the name then links to that page.
 */
const HOME = {
  unsplash: { name: 'Unsplash', href: 'https://unsplash.com/?utm_source=slidesdone&utm_medium=referral' },
  pexels: { name: 'Pexels', href: 'https://www.pexels.com/' },
} as const

export interface CreditParts { author: string | null; authorHref: string | null; provider: string; providerHref: string }

/** What a credit says and links to, or null when it is not a known provider's credit (then the saved sentence is shown as it is). */
export function creditParts(a: PhotoCredit): CreditParts | null {
  const m = /^Photo by (.+) on (Unsplash|Pexels)$/i.exec(a.source.trim())
  const key = a.provider ?? (m ? (m[2]!.toLowerCase() as 'unsplash' | 'pexels') : null)
  if (!key) return null
  const author = a.author?.trim() || (m ? m[1]!.trim() : null)
  return { author: author && !/^an? (unsplash|pexels) photographer$/i.test(author) ? author : null, authorHref: a.authorUrl ?? a.url ?? null, provider: HOME[key].name, providerHref: HOME[key].href }
}

const link: CSSProperties = { color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 3, pointerEvents: 'auto' }

/** The credit as plain inline text with its two links (for a dialog or a panel, outside a slide). */
export function PhotoCreditText({ credit }: { credit: PhotoCredit }) {
  const parts = creditParts(credit)
  if (!parts) return <>{credit.source}</>
  return (
    <>
      Photo by {parts.author ? (parts.authorHref ? <a href={parts.authorHref} target="_blank" rel="noopener noreferrer" className="underline">{parts.author}</a> : parts.author) : `${/^[aeiou]/i.test(parts.provider) ? 'an' : 'a'} ${parts.provider} photographer`} on <a href={parts.providerHref} target="_blank" rel="noopener noreferrer" className="underline">{parts.provider}</a>
    </>
  )
}

/**
 * The small caption on a picture (or on the foot of a slide whose background is the photo). Drawn in slide units: it scales with the slide. ONE line always: on a small
 * picture the sentence wrapped into five lines over the photo (full QA 2026-12-19, a Morph cover's corner photo). Its size fits the picture's width (`boxWidth`, slide
 * px), from 20 down to 11; when even that is too wide, the short form "Name / Unsplash" (both links kept, as Unsplash's guidelines allow) is used.
 */
export function PhotoCreditLabel({ credit, fontFamily, where = 'corner', boxWidth }: { credit: PhotoCredit; fontFamily: string; where?: 'corner' | 'centre'; boxWidth?: number | undefined }) {
  const parts = creditParts(credit)
  const pos: CSSProperties = where === 'centre' ? { left: '50%', transform: 'translateX(-50%)', bottom: '9%' } : { right: 12, bottom: 10 }
  const who = parts ? (parts.author ?? `${/^[aeiou]/i.test(parts.provider) ? 'an' : 'a'} ${parts.provider} photographer`) : ''
  const full = parts ? `Photo by ${who} on ${parts.provider}` : credit.source
  const room = boxWidth ? boxWidth * 0.92 - 24 : Infinity // (the label's own padding)
  const sizeFor = (text: string) => Math.min(20, Math.floor(room / (text.length * 0.56))) // an average letter is about 0.56 of the size
  const short = !!parts && !!parts.author && sizeFor(full) < 11
  const fontSize = Math.max(11, sizeFor(short ? `${parts!.author} / ${parts!.provider}` : full))
  const name = parts ? (parts.authorHref ? <a href={parts.authorHref} target="_blank" rel="noopener noreferrer" style={link}>{who}</a> : who) : null
  const home = parts ? <a href={parts.providerHref} target="_blank" rel="noopener noreferrer" style={link}>{parts.provider}</a> : null
  return (
    <div data-pt-credit="" style={{ position: 'absolute', ...pos, maxWidth: '92%', padding: '4px 12px', borderRadius: 6, background: 'rgba(0,0,0,0.58)', color: 'rgba(255,255,255,0.96)', fontFamily, fontSize, lineHeight: 1.3, textAlign: 'center', zIndex: 5, pointerEvents: 'none', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
      {parts ? (short ? <>{name} / {home}</> : <>Photo by {name} on {home}</>) : credit.source}
    </div>
  )
}
