import { beforeEach, describe, expect, it } from 'vitest'
import { getTheme } from '@prompttoppt/theme'
import { iconFields } from '@prompttoppt/icons'
import { presentationSchema, type Presentation } from '@prompttoppt/validation'
import * as C from './commands'
import { addIcon, replaceIcon, setIconLine, setIconLook, type IconPick } from './icon-commands'
import { useDoc } from './store'

/** Insert → Icons & stickers and a selected icon's controls (docs/ICONS.md) */
const mk = (): Presentation => { const theme = getTheme('cobalt'); return { schemaVersion: 1, id: 'p1', title: 'T', aspectRatio: '16:9', language: 'en', theme, sources: [], slides: [{ ...C.blankSlide(theme, 's0') }] } }
const doc = () => useDoc.getState().doc!
const apply = (label: string, r: (d: C.D) => void) => useDoc.getState().apply(label, r)
const els = () => doc().slides[0]!.elements
const pick = (kind: 'line' | '3d' | 'sticker', id: string, look?: 'clay') => iconFields(kind, id, { base: 'http://web.test', ...(look ? { look } : {}) }) as IconPick

beforeEach(() => { useDoc.getState().load(mk(), 1) })

describe('icons and stickers in the editor', () => {
  it('a line icon, a 3D icon and a sticker go on the slide in free spots, square, and the deck still validates', () => {
    const ids: string[] = []
    apply('a', (d) => { ids.push(addIcon(d, 's0', pick('line', 'rocket'))!) })
    apply('b', (d) => { ids.push(addIcon(d, 's0', pick('3d', 'rocket', 'clay'))!) })
    apply('c', (d) => { ids.push(addIcon(d, 's0', pick('sticker', 'party-popper'))!) })
    expect(presentationSchema.safeParse(doc()).success).toBe(true)
    const [l, t, s] = ids.map((id) => els().find((e) => e.id === id)!) as [never, never, never]
    expect(l).toMatchObject({ type: 'icon', kind: 'line', name: 'rocket', color: 'primary', width: 134, height: 134 })
    expect((l as { draw: unknown[] }).draw.length).toBeGreaterThan(0)
    expect(t).toMatchObject({ kind: '3d', look: 'clay', src: 'http://web.test/icons3d/rocket-clay.webp?v=1' })
    expect(s).toMatchObject({ kind: 'sticker', src: 'http://web.test/stickers/party-popper.webp?v=1' })
    const boxes = [l, t, s] as { x: number; y: number; width: number; height: number }[]
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const a = boxes[i]!, b = boxes[j]!; expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y).toBe(true) }
    expect(doc().slides[0]!.manual).toBe(true)
  })
  it('Replace keeps the place, size, turn, animation and colour; only what it shows changes (and the other kind\'s fields go)', () => {
    let id = ''
    apply('a', (d) => { id = addIcon(d, 's0', pick('line', 'rocket'))! })
    apply('move', (d) => C.updateElement(d, 's0', id, { x: 100, y: 120, width: 200, height: 200, rotation: 15, color: 'accent', animation: { type: 'fade', duration: 500, delay: 0 } } as never))
    apply('r', (d) => { replaceIcon(d, 's0', id, pick('line', 'lightbulb')) })
    expect(els().find((e) => e.id === id)).toMatchObject({ name: 'lightbulb', x: 100, y: 120, width: 200, rotation: 15, color: 'accent', animation: { type: 'fade' } })
    apply('r2', (d) => { replaceIcon(d, 's0', id, pick('3d', 'bulb')) })
    const e = els().find((x) => x.id === id) as Record<string, unknown>
    expect(e).toMatchObject({ kind: '3d', name: 'bulb', look: 'color', x: 100 }); expect(e['draw']).toBeUndefined()
    useDoc.getState().undo(); useDoc.getState().undo()
    expect(els().find((x) => x.id === id)).toMatchObject({ kind: 'line', name: 'rocket' })
  })
  it('a line icon\'s colour and weight (kept between 0.5 and 4); a 3D icon\'s look changes its picture; neither touches the other kind', () => {
    let l = '', t = ''
    apply('a', (d) => { l = addIcon(d, 's0', pick('line', 'rocket'))!; t = addIcon(d, 's0', pick('3d', 'rocket'))! })
    apply('c', (d) => { expect(setIconLine(d, 's0', [l, t], { color: '#FF0000', strokeWidth: 9 })).toBe(1) })
    expect(els().find((e) => e.id === l)).toMatchObject({ color: '#FF0000', strokeWidth: 4 })
    apply('k', (d) => { expect(setIconLook(d, 's0', [l, t], 'premium', 'http://web.test')).toBe(1) })
    expect(els().find((e) => e.id === t)).toMatchObject({ look: 'premium', src: 'http://web.test/icons3d/rocket-premium.webp?v=1' })
  })
  it('a locked icon or a locked slide is left alone', () => {
    let id = ''
    apply('a', (d) => { id = addIcon(d, 's0', pick('line', 'rocket'))! })
    apply('lock', (d) => C.updateElement(d, 's0', id, { locked: true }))
    apply('r', (d) => { expect(replaceIcon(d, 's0', id, pick('line', 'star'))).toBe(false) })
    apply('lockslide', (d) => { d.slides[0]!.locked = true })
    apply('add', (d) => { expect(addIcon(d, 's0', pick('line', 'star'))).toBeNull() })
  })
})
