import { permanentRedirect } from 'next/navigation'

/**
 * The script tool moved to /free-tools/text-to-ppt (2026-12-17): "text to PPT" is how people search for it (KEYWORDS.md §3, GROWTH_PLAN_2026-12-17.md A2).
 * This old address is a permanent (308) move, so links and search results carry over.
 */
export default function OldScriptTool(): never {
  permanentRedirect('/free-tools/text-to-ppt')
}
