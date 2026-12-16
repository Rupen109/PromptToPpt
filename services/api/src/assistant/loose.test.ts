import { describe, expect, it } from 'vitest'
import { elementOpsAnswer, intentSchema } from './understand.ts'
import { newSlidesOut, slidesOut } from './capabilities/writing.ts'

/**
 * Every kind of answer the model wrote that our checks used to reject although its meaning was plain (local QA ledger, 133 rejections in a week; one failed twice in a row
 * on the live paid model, 2026-12-16). Each line is one kind from docs/EDIT_WITH_AI_ANSWER_READING.md; the value is what the model wrote.
 */
const task = (family: string, values: Record<string, unknown>, targets: unknown[] = []) => intentSchema.parse({ tasks: [{ family, targets, values }] }).tasks[0]!
const ops = (o: Record<string, unknown>) => (task('element', { elements: [{ by: 'selected' }], ops: [o] }).values['ops'] as Record<string, unknown>[])[0]!

describe('the model\'s answer is read the way it was meant', () => {
  it('objects named loosely: "table", {"by":"all"}, "pictures"', () => {
    expect(task('comment', { action: 'add', text: 'x', on: 'table' }).values['on']).toEqual({ by: 'type', type: 'table' })
    // a bare "all" is NOT every object ("make all the titles blue" meant the titles, HN30): asked again; with a role or kind it is that
    expect(intentSchema.safeParse({ tasks: [{ family: 'element', values: { elements: [{ by: 'all' }], ops: [{ op: 'delete' }] } }] }).success).toBe(false)
    expect(task('element', { elements: [{ by: 'all', role: 'title' }], ops: [{ op: 'delete' }] }).values['elements']).toEqual([{ by: 'role', role: 'title' }])
    expect(task('element', { elements: ['all objects'], ops: [{ op: 'delete' }] }).values['elements']).toEqual([{ by: 'all_objects' }])
    expect(task('element', { elements: ['pictures'], ops: [{ op: 'delete' }] }).values['elements']).toEqual([{ by: 'type', type: 'image' }])
    expect(task('element', { elements: [{ by: 'role', role: 'headline' }], ops: [{ op: 'delete' }] }).values['elements']).toEqual([{ by: 'role', role: 'title' }])
  })
  it('colours: a name, a short code, a code without #', () => {
    expect(task('background', { color: 'navy' }).values['color']).toBe('#1E3A8A') // (the one colour table, resolve.ts)
    expect(task('background', { color: '#abc' }).values['color']).toBe('#aabbcc')
    expect(task('background', { color: '112233' }).values['color']).toBe('#112233')
  })
  it('listed values in other spellings: shapes, places, order, transitions, export formats', () => {
    expect(ops({ op: 'add_shape', shape: 'Rounded rectangle' })['shape']).toBe('roundRect')
    expect(ops({ op: 'add_shape', shape: 'circle', at: 'centre' })).toMatchObject({ shape: 'ellipse', at: 'center' })
    expect(ops({ op: 'table_order', column: 2, order: 'descending' })['order']).toBe('desc')
    expect(task('transition', { type: 'dissolve' }).values['type']).toBe('fade')
    expect(task('workflow', { action: 'download', format: 'PowerPoint' }).values).toMatchObject({ action: 'export', format: 'pptx' })
  })
  it('numbers out of range: a count of 1 for several shapes is no count; zero new slides is one', () => {
    expect(ops({ op: 'add_shape', shape: 'rect', count: 1 })['count']).toBeUndefined()
    expect(task('add_slide', { count: 0 }).values['count']).toBe(1)
  })
  it('words written as a list or an object: the text', () => {
    expect(task('transform', { goal: { what: 'more professional', for: 'executives' } }).values['goal']).toBe('more professional; executives')
    expect(task('text', { request: ['shorter', 'simpler'] }).values['request']).toBe('shorter; simpler')
  })
  it('a font written where the pair goes is the font named; an e-mail that is not one is not used', () => {
    expect(task('fonts', { pair: 'Georgia' }).values).toMatchObject({ font: 'Georgia' })
    expect(task('workflow', { action: 'share', email: 'my boss' }).values['email']).toBeUndefined()
  })
  it('more than a step does is clipped, never a failed answer: 7 operations, 8 object answers', () => {
    const seven = Array.from({ length: 7 }, () => ({ op: 'delete' }))
    expect((task('element', { elements: [{ by: 'selected' }], ops: seven }).values['ops'] as unknown[]).length).toBe(5)
    const eight = Array.from({ length: 8 }, (_, i) => ({ index: i, elements: [], ops: [{ op: 'delete' }] }))
    expect(elementOpsAnswer.parse({ tasks: eight }).tasks).toHaveLength(6)
  })
  it('what still means nothing is rejected as before (the repair pass, then the salvage reading)', () => {
    expect(intentSchema.safeParse({ tasks: [{ family: 'background', values: { color: 'sparkly' } }] }).success).toBe(false)
    expect(intentSchema.safeParse({ tasks: [{ family: 'make_magic', values: {} }] }).success).toBe(false)
  })
  it('a writer slide with its fields on the entry instead of under "content" is the same slide', () => {
    expect(slidesOut.parse({ slides: [{ slideId: 's1', layout: 'title-body', title: 'A', bullets: ['x'] }] }).slides[0]).toEqual({ slideId: 's1', content: { layout: 'title-body', title: 'A', bullets: ['x'] } })
    expect(newSlidesOut.parse({ slides: [{ layout: 'quote', quote: 'Q' }] }).slides[0]).toEqual({ content: { layout: 'quote', quote: 'Q' } })
  })
  it('second QA round (2026-12-16): a role that is an object kind, a stacked chart type, an export to video', () => {
    expect(task('element', { elements: [{ by: 'role', role: 'logo' }], ops: [{ op: 'delete' }] }).values['elements']).toEqual([{ by: 'type', type: 'image' }])
    expect(task('visual', { chartType: 'stacked_bar_100', where: 'update' }).values).toMatchObject({ chartType: 'bar', stack: 'percent' })
    expect(task('visual', { chartType: 'stacked area' }).values).toMatchObject({ chartType: 'area', stack: 'stacked' })
    const v = intentSchema.parse({ kind: 'edit', tasks: [{ family: 'workflow', values: { action: 'export', format: 'mp4' } }, { family: 'lock_slide', targets: [{ by: 'number', n: 1 }], values: { locked: true } }] })
    expect(v.tasks.map((t) => t.family)).toEqual(['lock_slide'])
    expect(v.unsupported).toContain('video')
  })
  it('a glow colour with no shadow is a glow; "all" as the words to style means no particular words (GP02, HN30)', () => {
    expect(ops({ op: 'text_style', glowColor: 'pink' })).toMatchObject({ shadow: 'glow', glowColor: '#DB2777' })
    expect(ops({ op: 'text_style', words: 'all', color: '#1E88E5' })['words']).toBeUndefined()
    expect(ops({ op: 'text_style', words: 'Revenue', color: '#1E88E5' })['words']).toBe('Revenue')
  })
  it('fifth round (2026-12-16): slide references among the objects go to the slides; a missing request is the part\'s words; a bare list of object answers is read', () => {
    const t = intentSchema.parse({ tasks: [{ family: 'element', targets: [], values: { elements: [{ by: 'number', n: 2 }, { by: 'role', role: 'title' }], ops: [{ op: 'delete' }] } }] }).tasks[0]!
    expect(t.targets).toEqual([{ by: 'number', n: 2 }])
    expect(t.values['elements']).toEqual([{ by: 'role', role: 'title' }])
    expect(intentSchema.parse({ tasks: [{ family: 'text', values: {}, phrase: 'make slide 3 shorter' }] }).tasks[0]!.values['request']).toBe('make slide 3 shorter')
    const a = elementOpsAnswer.parse([{ index: 11, elements: [{ by: 'number', n: 2 }], ops: [{ op: 'delete' }] }])
    expect(a.tasks[0]!.index).toBe(11)
    expect(a.tasks[0]!.elements).toEqual([])
  })
})
