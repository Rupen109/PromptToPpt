import { current, isDraft, type Draft } from 'immer'
import { slideBase } from '@prompttoppt/theme'
import type { Presentation, Slide, Theme } from '@prompttoppt/validation'

/**
 * Document commands: small PURE mutators over an immer draft. The store turns each call into patches + inverse patches,
 * which is what makes undo/redo exact (spec §9: command/diff based, never a reload). IDs are injected for testability.
 */
export type D = Draft<Presentation>

export type IdGen = () => string

export const newId: IdGen = () => globalThis.crypto.randomUUID()

/** a draft (or anything) as a plain copy: structuredClone throws on immer draft proxies, so they are unwrapped first */
export const plain = <T>(x: T): T => structuredClone(isDraft(x) ? (current(x as Draft<T>) as T) : x)

/** the theme a slide is composed and its own look worked out in: the deck's, with the slide's own brand on it (theme slide-theme.ts); a plain copy, never a draft */
export const baseOf = (d: D, s: Draft<Slide> | Slide): Theme => slideBase(plain(d.theme) as Theme, ownInputs(s))

/** what makes a slide's theme its own before its own look: its own brand and its own light/dark mode (theme slide-theme.ts) */
export const ownInputs = (s: Draft<Slide> | Slide): Pick<Slide, 'brand' | 'mode'> => ({ ...(s.brand ? { brand: plain(s.brand) as Slide['brand'] } : {}), ...(s.mode ? { mode: s.mode } : {}) })

export const findSlide = (d: D, slideId: string) => d.slides.find((s) => s.id === slideId)
