import { AlertCircle, CheckCircle2, Info, Loader2, X } from '@prompttoppt/ui/icons'
import { dismiss, useNotes } from '@/lib/notify'

/** The app's messages (lib/notify.ts), bottom-left, newest at the bottom. The connection banner keeps the bottom centre. */
export function Notifications() {
  const notes = useNotes((s) => s.notes)
  if (!notes.length) return null
  return (
    <div data-testid="notifications" className="fixed bottom-6 left-6 z-[60] flex flex-col gap-2 max-w-[min(440px,calc(100vw-3rem))] pointer-events-none">
      {notes.map((n) => (
        <div key={n.id} role={n.tone === 'error' ? 'alert' : 'status'} data-tone={n.tone} className={`pointer-events-auto flex items-start gap-2 rounded-lg px-3.5 py-2.5 text-sm shadow-lg ${n.tone === 'error' ? 'bg-red-700 text-white' : 'bg-foreground text-white'}`}>
          <span className="mt-0.5 shrink-0">{n.sticky ? <Loader2 aria-hidden size={16} className="animate-spin" /> : n.tone === 'error' ? <AlertCircle aria-hidden size={16} /> : n.tone === 'success' ? <CheckCircle2 aria-hidden size={16} /> : <Info aria-hidden size={16} />}</span>
          <span className="flex-1">{n.text}{n.count > 1 && <span className="ml-1.5 text-xs opacity-75">×{n.count}</span>}</span>
          {n.action && <button onClick={() => { n.action!.run(); dismiss(n.key) }} className="font-semibold underline shrink-0">{n.action.label}</button>}
          {!n.sticky && <button onClick={() => dismiss(n.key)} aria-label="Dismiss" className="shrink-0 opacity-75 hover:opacity-100 -mr-1"><X aria-hidden size={16} /></button>}
        </div>
      ))}
    </div>
  )
}
