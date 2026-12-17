import { permanentRedirect } from 'next/navigation'

/**
 * /free-templates was a 404 although the ten collections sit under it (SEO keyword audit 2026-12-17, G4): anyone who trimmed an address landed nowhere. It is now a
 * permanent (308) move to the free templates hub, /free-ppt-templates. The collections at /free-templates/<slug> are unchanged.
 */
export default function FreeTemplatesIndex(): never {
  permanentRedirect('/free-ppt-templates')
}
