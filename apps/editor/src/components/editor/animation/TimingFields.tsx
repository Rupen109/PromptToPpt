import { EFFECT_EASINGS, EFFECT_START, type Effect } from '@prompttoppt/validation'
import { NumberField, SelectField } from './fields'
import { START_LABEL, easingLabel } from './labels'
import { fromSeconds, toSeconds } from '@/editor/animation-model'

const REPEATS = [{ value: '1', label: 'None' }, { value: '2', label: '2' }, { value: '3', label: '3' }, { value: '5', label: '5' }, { value: '10', label: '10' }, { value: 'end', label: 'Until end of slide' }] as const

/** The always-visible part of Timing (PowerPoint's ribbon): Start, Duration and Delay of the active effect, compact. */
export function TimingFields({ effect, onChange, disabled }: { effect: Effect | undefined; onChange: (patch: Partial<Effect>) => void; disabled?: boolean }) {
  const off = disabled || !effect
  const e = effect
  return (
    <div className="flex flex-col gap-1" role="group" aria-label="Timing" data-testid="fx-timing">
      <SelectField dense label="Start" width="w-[112px]" testId="fx-start" disabled={off} value={e?.start ?? 'click'} options={EFFECT_START.map((s) => ({ value: s, label: START_LABEL[s] }))} onChange={(v) => onChange({ start: v })} />
      <NumberField dense label="Duration" testId="fx-duration" disabled={off} min={0.05} max={20} step={0.1} unit="s" value={toSeconds(e?.duration ?? 600)} onCommit={(v) => { const ms = fromSeconds(String(v)); if (ms !== null) onChange({ duration: ms }) }} />
      <NumberField dense label="Delay" testId="fx-delay" disabled={off} min={0} max={20} step={0.1} unit="s" value={toSeconds(e?.delay ?? 0)} onCommit={(v) => { const ms = fromSeconds(String(v)); if (ms !== null) onChange({ delay: ms }) }} />
    </div>
  )
}

/** The rest of Timing, in the "More timing" panel: Easing, Repeat and Rewind (plus what the ribbon passes: the trigger). */
export function MoreTimingFields({ effect, onChange, disabled, children }: { effect: Effect | undefined; onChange: (patch: Partial<Effect>) => void; disabled?: boolean; children?: React.ReactNode }) {
  const off = disabled || !effect
  const e = effect
  return (
    <div className="flex flex-col gap-2" role="group" aria-label="More timing" data-testid="fx-more-timing-fields">
      <SelectField label="Easing" width="w-[200px]" testId="fx-easing" disabled={off} value={e?.easing ?? 'ease-out'} options={EFFECT_EASINGS.map((x) => ({ value: x, label: easingLabel(x) }))} onChange={(v) => onChange({ easing: v })} />
      <SelectField label="Repeat" width="w-[200px]" testId="fx-repeat" disabled={off} value={e?.loop ? 'end' : String(e?.repeat ?? 1)} options={REPEATS} onChange={(v) => onChange(v === 'end' ? { loop: true } : { repeat: Number(v), loop: undefined })} />
      {children}
      <label className="flex items-center gap-2 text-xs text-slate-600 pl-[60px]"><input type="checkbox" data-testid="fx-reverse" disabled={off} checked={e?.reverse ?? false} onChange={(ev) => onChange({ reverse: ev.target.checked })} />Rewind when done</label>
    </div>
  )
}
