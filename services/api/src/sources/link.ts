import { type Extracted, fetchPage } from './extract.ts'
import { SourceError } from './errors.ts'
import { type FetchLike, parseGoogleLink, readGoogle } from './google.ts'
import { isYouTubeLink, YOUTUBE_HELP } from './transcript.ts'

/** A link a person pasted: a Google Doc / Sheet / Slides is read through its export, anything else is read as a public web page. */
/** the transport pages are fetched with: the safe fetcher in production; a test can supply the pages it serves (the SSRF check of the address itself still runs) */
export const linkTransport: { fetch?: FetchLike | undefined } = {}

export async function readLink(rawUrl: string, fetchImpl: FetchLike | undefined = linkTransport.fetch): Promise<Extracted> {
  if (isYouTubeLink(rawUrl)) throw new SourceError(YOUTUBE_HELP) // never fetched: see transcript.ts
  const google = parseGoogleLink(rawUrl.trim())
  return google ? readGoogle(google, fetchImpl) : fetchPage(rawUrl, fetchImpl)
}
