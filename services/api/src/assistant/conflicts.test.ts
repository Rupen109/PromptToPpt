import { describe, expect, it } from 'vitest'
import { checkedConflicts, conflictQuestion } from './conflicts.ts'

/** Sources that disagree (docs/EDIT_WITH_AI_AUDIT.md, pass F part 3): what the writer reports is checked by code before anyone is asked. */
const material = [
  { id: 'src1', title: 'Annual report 2024', text: 'Revenue for 2024 was ₹4.2 cr, up from the year before. We have 120 staff.' },
  { id: 'src2', title: 'Investor update', text: 'In 2024 revenue reached ₹3.9 cr. Headcount: 120 people.' },
]
const revenue = { what: 'revenue in 2024', values: [{ value: '₹4.2 cr', source: 'src1' }, { value: '₹3.9 cr', source: 'src2' }] }

describe('sources that disagree (pass F)', () => {
  it('a real disagreement is kept, with each source\'s title', () => {
    const got = checkedConflicts([revenue], material, 'add the 2024 results to slide 3')
    expect(got).toHaveLength(1)
    expect(got[0]!.titles).toEqual({ src1: 'Annual report 2024', src2: 'Investor update' })
  })
  it('what is not true is dropped: a value not written in the source it names, one source only, the same figure written two ways, a made-up source', () => {
    expect(checkedConflicts([{ what: 'revenue', values: [{ value: '₹4.2 cr', source: 'src1' }, { value: '₹5.0 cr', source: 'src2' }] }], material, 'x')).toEqual([])
    expect(checkedConflicts([{ what: 'revenue', values: [{ value: '₹4.2 cr', source: 'src1' }, { value: '120 staff', source: 'src1' }] }], material, 'x')).toEqual([])
    expect(checkedConflicts([{ what: 'headcount', values: [{ value: '120 staff', source: 'src1' }, { value: '120 people', source: 'src2' }] }], material, 'x')).toEqual([])
    expect(checkedConflicts([{ what: 'revenue', values: [{ value: '₹4.2 cr', source: 'src1' }, { value: '₹3.9 cr', source: 'nope' }] }], material, 'x')).toEqual([])
    expect(checkedConflicts(undefined, material, 'x')).toEqual([])
  })
  it('the person\'s own message settles it: a choice they made (one value, or both) is not asked about again', () => {
    const q = conflictQuestion(checkedConflicts([revenue], material, 'add the 2024 results'), 'add the 2024 results')
    expect(q.text).toBe('Your sources disagree on revenue in 2024: ₹4.2 cr in "Annual report 2024", but ₹3.9 cr in "Investor update". Which should I use? Nothing was changed yet.')
    expect(q.options.map((o) => o.label)).toEqual(['Use ₹4.2 cr', 'Use ₹3.9 cr', 'Show both, with where each comes from'])
    for (const o of q.options) expect(checkedConflicts([revenue], material, o.reply)).toEqual([])
  })
})
