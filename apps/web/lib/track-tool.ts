import { FREE_TOOL_IDS, type FreeToolId, type FreeToolStep } from '@prompttoppt/validation/free-tool-runs'
import { API_URL } from './env'

/** the tool a page is, from its address (/free-tools/pdf-to-ppt → pdf-to-ppt); undefined for an address that is not a counted tool */
export const toolIdOf = (path: string): FreeToolId | undefined => {
  const id = path.split('?')[0]!.replace(/\/+$/, '').split('/').pop()
  return (FREE_TOOL_IDS as readonly string[]).includes(id ?? '') ? (id as FreeToolId) : undefined
}

/**
 * Tell the API a free tool ran (`run`: it produced its result) or was used (`use`: the visitor downloaded, copied or carried the result on). Anonymous: the request holds the
 * tool's name and the step, with no cookie and no other data. It never waits, never throws and never shows anything: a failed count is not the visitor's problem.
 */
export function trackToolRun(tool: FreeToolId | undefined, step: FreeToolStep): void {
  if (!tool || typeof window === 'undefined') return
  try {
    void fetch(`${API_URL}/api/v1/free-tools/runs`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tool, step }), credentials: 'omit', keepalive: true }).catch(() => undefined)
  } catch { /* nothing to do */ }
}
