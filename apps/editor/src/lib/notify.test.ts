import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SHOWN_AT_ONCE, clearNotes, dismiss, notify, useNotes } from './notify'

/** One notification centre (docs/EDITOR_RELIABILITY.md §2.8): each message its own timer, no stacking of the same message, work in progress until done. */
const texts = () => useNotes.getState().notes.map((n) => n.text)
beforeEach(() => { vi.useFakeTimers(); clearNotes() })
afterEach(() => { clearNotes(); vi.useRealTimers() })

describe('notify', () => {
  it('a newer message never cuts an older one short (the old toast bug): each has its own timer', () => {
    notify('First')
    vi.advanceTimersByTime(4000)
    notify('Second')
    expect(texts()).toEqual(['First', 'Second'])
    vi.advanceTimersByTime(1001) // First's 5 s are up; Second has 4 s left
    expect(texts()).toEqual(['Second'])
    vi.advanceTimersByTime(4000)
    expect(texts()).toEqual([])
  })

  it('the same message again is shown once, with a count, and its time starts again', () => {
    notify('Unlock the slide first.')
    vi.advanceTimersByTime(4000)
    notify('Unlock the slide first.')
    notify('Unlock the slide first.')
    expect(useNotes.getState().notes).toHaveLength(1)
    expect(useNotes.getState().notes[0]!.count).toBe(3)
    vi.advanceTimersByTime(4000)
    expect(texts()).toEqual(['Unlock the slide first.']) // 8 s after the first, 4 s after the last
  })

  it('errors stay longer than news', () => {
    notify('Saved.')
    notify('Could not delete.', { tone: 'error' })
    vi.advanceTimersByTime(6000)
    expect(texts()).toEqual(['Could not delete.'])
    vi.advanceTimersByTime(3500)
    expect(texts()).toEqual([])
  })

  it('work in progress stays until it is replaced by its outcome (same key), which then times out', () => {
    notify('Preparing PDF…', { key: 'export', sticky: true })
    vi.advanceTimersByTime(60_000)
    expect(texts()).toEqual(['Preparing PDF…'])
    notify('Preparing PDF… slide 3 of 9', { key: 'export', sticky: true })
    expect(texts()).toEqual(['Preparing PDF… slide 3 of 9'])
    notify('PDF downloaded.', { key: 'export', tone: 'success' })
    expect(useNotes.getState().notes[0]).toMatchObject({ text: 'PDF downloaded.', count: 1, sticky: false })
    vi.advanceTimersByTime(5001)
    expect(texts()).toEqual([])
  })

  it(`at most ${SHOWN_AT_ONCE} at once: the oldest news goes first, work in progress stays`, () => {
    notify('Exporting…', { key: 'export', sticky: true })
    for (const t of ['a', 'b', 'c', 'd']) notify(t)
    expect(texts()).toEqual(['Exporting…', 'c', 'd'])
    dismiss('export')
    expect(texts()).toEqual(['c', 'd'])
  })
})
