import { useCallback, useRef, useState, type RefObject } from 'react'
import type { MorphHandle } from '@prompttoppt/ui'
import type { Slide } from '@prompttoppt/validation'

/** A Morph in progress: the slide it goes to, the direction, and which elements of the slide being left an exit effect had already removed. */
export interface MorphStep { to: number; dir: 1 | -1; hidden: ReadonlySet<string> }

/**
 * Moving from one slide to another with a Morph: ONE rule for every place a deck is played (Present mode and the shared view; full QA 2026-12-19 found the shared view
 * played a Morph deck as plain fades). Forwards, the slide arrived at brings its Morph; backwards, the slide being left plays its Morph in reverse.
 * `begin` starts the Morph when the move is one (true) and the caller then waits for the MorphLayer's onDone (`done`); otherwise it returns false and the caller moves
 * the plain way. `morphed` says the slide just arrived by a Morph (its entrance: it does not fade in again).
 */
export function useMorphStep(slides: readonly Slide[] | undefined, rootRef: RefObject<HTMLElement | null>) {
  const [morph, setMorph] = useState<MorphStep | null>(null)
  const [morphed, setMorphed] = useState(false)
  const handle = useRef<MorphHandle | null>(null)
  const begin = useCallback((i: number, target: number, dir: 1 | -1): boolean => {
    if (!slides || (dir === 1 ? slides[target] : slides[i])?.transition?.type !== 'morph') { setMorphed(false); return false }
    const hidden = new Set([...(rootRef.current?.querySelectorAll<HTMLElement>('[data-pt-el]') ?? [])].filter((el) => getComputedStyle(el).visibility === 'hidden').map((el) => el.dataset['ptEl']!))
    setMorph({ to: target, dir, hidden })
    return true
  }, [slides, rootRef])
  /** the Morph has finished: the caller shows slide `to` (arrived by the Morph) */
  const done = useCallback((show: (to: number, dir: 1 | -1) => void) => {
    if (!morph) return
    show(morph.to, morph.dir); setMorphed(true); setMorph(null)
  }, [morph])
  /** a jump (Home, End, a thumbnail): no Morph, the slide shown plainly */
  const reset = useCallback(() => { setMorph(null); setMorphed(false) }, [])
  return { morph, setMorph, morphed, setMorphed, handle, begin, done, reset }
}
