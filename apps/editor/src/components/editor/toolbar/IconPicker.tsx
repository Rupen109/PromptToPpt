import { useMemo, useState } from 'react'
import { STICKER_GROUPS, STICKERS, LOOKS_3D, LOOK_3D_LABEL, iconFields, iconPictureUrl, lineDrawing, searchIcons, type IconKind, type IconRef, type Look3d } from '@prompttoppt/icons'
import { Search } from '@prompttoppt/ui/icons'
import { WEB_URL } from '@/lib/env'
import type { IconPick } from '@/editor/icon-commands'

/**
 * Insert → Icons & stickers (docs/ICONS.md): one panel, three sets: 3D icons (in four looks), line icons (they take the deck's colours) and stickers (by group).
 * A search finds by meaning ("growth" finds the rising chart). This module carries the catalogues, so the editor loads it only when the panel opens (TopToolbar: lazy).
 */
const TABS: { kind: IconKind; label: string }[] = [{ kind: '3d', label: '3D icons' }, { kind: 'line', label: 'Line icons' }, { kind: 'sticker', label: 'Stickers' }]
const PAGE = 120
const GROUP_LABEL: Record<string, string> = { 'Smileys & Emotion': 'Smileys', 'People & Body': 'People', 'Animals & Nature': 'Nature', 'Food & Drink': 'Food', 'Travel & Places': 'Travel', Activities: 'Activities', Objects: 'Objects', Symbols: 'Symbols' }

export function LineIconSvg({ name, size = 28 }: { name: string; size?: number }) {
  const draw = lineDrawing(name)
  if (!draw) return null
  return <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">{draw.map(([tag, a], i) => { const El = tag; return <El key={i} {...(a as Record<string, string | number>)} /> })}</svg>
}

export default function IconPicker({ onPick, start = '3d', look: startLook = 'color', replacing = false }: { onPick: (p: IconPick) => void; start?: IconKind; look?: Look3d; replacing?: boolean }) {
  const [kind, setKind] = useState<IconKind>(start)
  const [q, setQ] = useState('')
  const [look, setLook] = useState<Look3d>(startLook)
  const [group, setGroup] = useState<string | null>(null)
  const [shown, setShown] = useState(PAGE)
  const results: IconRef[] = useMemo(() => {
    const all = searchIcons(q, kind, 2000)
    if (kind !== 'sticker' || !group || q.trim()) return all
    const inGroup = new Set(STICKERS.filter((s) => s.group === group).map((s) => s.id))
    return all.filter((r) => inGroup.has(r.id))
  }, [q, kind, group])
  const pick = (r: IconRef) => { const f = iconFields(r.kind, r.id, { look, base: WEB_URL }); if (f) onPick(f as IconPick) }
  const tab = (k: IconKind) => { setKind(k); setShown(PAGE) }

  return (
    <div className="p-3 w-full" data-testid="icon-picker">
      <label className="relative block mb-2">
        <span className="sr-only">Search icons and stickers</span>
        <Search aria-hidden size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input autoFocus type="search" data-testid="icon-search" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE) }} placeholder={replacing ? 'Search for the new icon, e.g. growth' : 'Search, e.g. growth, team, rocket'} className="w-full h-9 pl-8 pr-2 rounded-lg border border-border text-sm" />
      </label>
      <div role="tablist" aria-label="Icon sets" className="flex gap-1 mb-2">
        {TABS.map((t) => <button key={t.kind} type="button" role="tab" aria-selected={kind === t.kind} data-testid={`icon-tab-${t.kind}`} onClick={() => tab(t.kind)} className={`flex-1 h-8 rounded-lg text-sm font-medium ${kind === t.kind ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`}>{t.label}</button>)}
      </div>
      {kind === '3d' && (
        <div role="group" aria-label="3D look" className="flex gap-1 mb-2">
          {LOOKS_3D.map((l) => <button key={l} type="button" aria-pressed={look === l} data-testid={`icon-look-${l}`} onClick={() => setLook(l)} className={`flex-1 h-7 rounded-md border text-xs ${look === l ? 'border-primary bg-primary/10 text-primary font-semibold' : 'border-border hover:bg-slate-50'}`}>{LOOK_3D_LABEL[l]}</button>)}
        </div>
      )}
      {kind === 'sticker' && !q.trim() && (
        <div role="group" aria-label="Sticker groups" className="flex flex-wrap gap-1 mb-2">
          {[null, ...STICKER_GROUPS].map((g) => <button key={g ?? 'all'} type="button" aria-pressed={group === g} data-testid={`sticker-group-${g ? GROUP_LABEL[g]!.toLowerCase() : 'all'}`} onClick={() => { setGroup(g); setShown(PAGE) }} className={`px-2 h-6 rounded-full border text-xs ${group === g ? 'border-primary bg-primary/10 text-primary font-semibold' : 'border-border hover:bg-slate-50'}`}>{g ? GROUP_LABEL[g] : 'All'}</button>)}
        </div>
      )}
      {kind === 'line' && <p className="text-xs text-slate-500 mb-2">Line icons take your deck&apos;s colours; change the colour once it is on the slide.</p>}
      {results.length === 0 ? (
        <p role="status" className="text-sm text-slate-500 py-6 text-center">{`Nothing called "${q.trim()}" here.`}{kind !== 'line' ? ' Try the line icons: there are more of them.' : ' Try another word.'}</p>
      ) : (
        <div role="list" aria-label={`${TABS.find((t) => t.kind === kind)!.label}${q ? ` for ${q}` : ''}`} className="grid grid-cols-6 gap-1 max-h-[46vh] overflow-y-auto pr-1">
          {results.slice(0, shown).map((r) => (
            <button key={r.id} type="button" role="listitem" title={r.title} aria-label={r.title} data-testid={`icon-${r.kind}-${r.id}`} onClick={() => pick(r)} className="aspect-square rounded-lg grid place-items-center hover:bg-slate-100 focus-visible:bg-slate-100 text-slate-800">
              {r.kind === 'line' ? <LineIconSvg name={r.id} /> : <img src={r.kind === '3d' ? iconPictureUrl('3d', r.id, look, WEB_URL) : iconPictureUrl('sticker', r.id, 'color', WEB_URL)} alt="" loading="lazy" draggable={false} className="w-11 h-11 object-contain" />}
            </button>
          ))}
        </div>
      )}
      {results.length > shown && <button type="button" data-testid="icon-more" onClick={() => setShown((n) => n + PAGE)} className="mt-2 w-full h-8 rounded-lg border border-border text-sm hover:bg-slate-50">Show more ({results.length - shown})</button>}
      <p className="mt-2 text-[11px] text-slate-400">3D icons: 3dicons (CC0). Stickers: Microsoft Fluent Emoji (MIT). Line icons: Lucide (ISC).</p>
    </div>
  )
}
