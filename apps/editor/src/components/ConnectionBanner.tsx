import { CheckCircle2, CloudOff, Loader2, ServerCrash, WifiOff, Gauge } from '@prompttoppt/ui/icons'
import { probeNow, useConnectivity } from '@/lib/connectivity'
import { useSaveState } from '@/editor/autosave'

/**
 * The one place the app talks about the connection (lib/connectivity.ts decides the state). Bottom-centre, so it never moves the page.
 * What it says about the open presentation's changes comes from the editor's real save state: "saved on this device" only when that write
 * worked, "keep this tab open" when nothing but this tab holds them.
 */
export function ConnectionBanner() {
  const { state, reconnecting, restoredAt } = useConnectivity()
  const save = useSaveState()
  const restored = state === 'online' && restoredAt !== null
  if (state === 'online' && !restored) return null

  const changes = save.deckId && save.unsaved
    ? save.local === 'written' ? 'Your changes are saved on this device and will sync automatically.' : save.local === 'failed' ? 'Your latest changes are only in this tab: keep it open until they sync.' : 'Keep this tab open until your changes sync.'
    : null

  let icon = <WifiOff aria-hidden size={16} />
  let tone = 'bg-slate-900 text-white'
  let text: string
  if (restored) {
    icon = <CheckCircle2 aria-hidden size={16} />
    tone = 'bg-green-700 text-white'
    text = save.deckId && save.unsaved ? 'Back online. Syncing your changes…' : 'Back online.'
  } else if (state === 'unstable') {
    icon = <Gauge aria-hidden size={16} />
    tone = 'bg-amber-100 text-amber-950 border border-amber-300'
    text = 'Your connection is slow or unstable. Some things may take longer.'
  } else if (state === 'offline') {
    text = `You're offline. ${changes ?? 'Changes you make will sync when you are back online.'}`
  } else if (state === 'server_down') {
    icon = <ServerCrash aria-hidden size={16} />
    text = `SlidesDone is not responding right now. This is on our side, not your connection. ${changes ?? ''}`.trim()
  } else {
    icon = <CloudOff aria-hidden size={16} />
    text = `Can't reach SlidesDone. Check your internet connection. ${changes ?? ''}`.trim()
  }

  return (
    // a phone: the whole width of the screen, the message on its own lines and the status / "Try now" under it (side by side they squeezed the message
    // into a column one word wide)
    <div role="status" aria-live="polite" data-testid="connection-banner" data-state={restored ? 'restored' : state} className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[1000] w-[calc(100vw-24px)] sm:w-max max-w-[min(680px,calc(100vw-24px))]">
      <div className={`rounded-xl shadow-lg px-4 py-2.5 text-sm flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-1 ${tone}`}>
        <span className="shrink-0">{icon}</span>
        <span className="flex-1 min-w-0 max-sm:basis-[calc(100%-2.75rem)] leading-snug">{text}</span>
        {!restored && state !== 'unstable' && (reconnecting || state !== 'offline') && (
          <span className="flex items-center gap-3 max-sm:w-full max-sm:pl-8 max-sm:text-[13px]">
            {reconnecting && <span className="inline-flex items-center gap-1.5 opacity-80"><Loader2 aria-hidden size={14} className="animate-spin" />Reconnecting…</span>}
            {state !== 'offline' && <button onClick={() => void probeNow()} className="font-semibold underline">Try now</button>}
          </span>
        )}
      </div>
    </div>
  )
}
