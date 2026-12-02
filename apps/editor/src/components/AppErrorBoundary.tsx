import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RefreshCw } from '@prompttoppt/ui/icons'

/** a page's code could not be downloaded: a new version was deployed since this tab opened (the old file names are gone), or the connection dropped */
export const isChunkError = (e: unknown) => e instanceof Error && /dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError|Loading chunk [\w-]+ failed|Unable to preload CSS/i.test(`${e.name} ${e.message}`)

const RELOADED = 'slidesdone:chunk-reload'
/** reload once for a missing page file (a deploy happened); a second failure within a minute shows the screen instead of looping */
export function reloadForNewVersion(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOADED) ?? 0)
    if (Date.now() - last < 60_000) return false
    sessionStorage.setItem(RELOADED, String(Date.now()))
  } catch { /* storage blocked: reload anyway, the screen catches a second failure */ }
  location.reload()
  return true
}

/**
 * The last line: something in the app failed to draw. Instead of a blank page the person gets a plain screen with Reload.
 * Saved work is on the server; edits not yet saved were written to this device by the editor (local-drafts.ts) as they were made and are
 * offered back when the presentation opens again, so the words promise nothing more than that.
 */
export class AppErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null; offline: boolean }> {
  override state: { error: Error | null; offline: boolean } = { error: null, offline: false }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[app] page failed:', error.message, info.componentStack?.split('\n').slice(0, 4).join(' | '))
    if (isChunkError(error)) {
      if (!navigator.onLine) { this.setState({ offline: true }); window.addEventListener('online', () => location.reload(), { once: true }); return }
      reloadForNewVersion()
    }
  }
  override render() {
    const { error, offline } = this.state
    if (!error) return this.props.children
    const chunk = isChunkError(error)
    return (
      <div role="alert" className="min-h-screen grid place-items-center bg-slate-50 p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-border p-6 text-center shadow-sm">
          <AlertTriangle aria-hidden className="mx-auto text-amber-600" size={32} />
          <h1 className="mt-3 text-lg font-semibold text-slate-900">{offline ? "You're offline" : chunk ? 'This page needs to reload' : 'Something went wrong on this page'}</h1>
          <p className="mt-2 text-sm text-slate-600">
            {offline
              ? 'This part of SlidesDone could not be loaded without a connection. It opens by itself when you are back online.'
              : chunk
                ? 'SlidesDone was updated since this tab was opened. Reload to continue with the new version.'
                : 'Reload to continue. Everything already saved is safe, and changes that had not been saved yet are offered back when you open the presentation again.'}
          </p>
          <button onClick={() => location.reload()} className="mt-5 inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-foreground text-white text-sm font-semibold"><RefreshCw aria-hidden size={16} />Reload</button>
          <a href="/" className="block mt-3 text-sm text-slate-600 underline">Go to my presentations</a>
        </div>
      </div>
    )
  }
}
