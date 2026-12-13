import { describe, expect, it } from 'vitest'
import { describeItem, resolveAttachmentUses, type AttachmentItem } from './roles.ts'

const item = (o: Partial<AttachmentItem> & { ref: string }): AttachmentItem => ({ id: o.ref.toLowerCase(), type: 'image', pictureKind: 'photo', title: o.ref, url: `https://x.test/${o.ref}.jpg`, ...o })

describe('what each attachment is for (the model says, code checks, facts decide when the words say nothing)', () => {
  it('said uses are kept when the attachment can do them; "read" is always among them', () => {
    const p = resolveAttachmentUses([{ ref: 'A1', use: 'show' }, { ref: 'A2', use: 'look' }, { ref: 'a3', use: 'logo' }], [item({ ref: 'A1' }), item({ ref: 'A2' }), item({ ref: 'A3' })])
    expect(p.show.map((i) => i.ref)).toEqual(['A1'])
    expect(p.look.map((i) => i.ref)).toEqual(['A2'])
    expect(p.logo?.ref).toBe('A3') // (refs are matched without case)
    expect([...p.uses.get('a1')!]).toEqual(['read', 'show'])
    expect(p.notes).toEqual([])
  })
  it('nothing said: a PHOTO is shown; a picture of a table, a chart or text is read; files and links are read', () => {
    const p = resolveAttachmentUses(undefined, [item({ ref: 'A1' }), item({ ref: 'A2', pictureKind: 'table' }), item({ ref: 'A3', pictureKind: null }), item({ ref: 'A4', type: 'pdf', pictureKind: null, url: null })])
    expect(p.show.map((i) => i.ref)).toEqual(['A1'])
    expect([...p.uses.get('a2')!]).toEqual(['read'])
    expect([...p.uses.get('a3')!]).toEqual(['read']) // (an older picture with no kind is not guessed to be a photo)
    expect([...p.uses.get('a4')!]).toEqual(['read'])
  })
  it('a use the attachment cannot do is refused in plain words, never done: a PDF shown, a web page as the logo, a Word file as a look', () => {
    const p = resolveAttachmentUses([{ ref: 'A1', use: 'show' }, { ref: 'A2', use: 'logo' }, { ref: 'A3', use: 'look' }, { ref: 'A4', use: 'look' }], [
      item({ ref: 'A1', type: 'pdf', title: 'Report.pdf', url: null }), item({ ref: 'A2', type: 'url', title: 'acme.com', url: 'https://acme.com' }), item({ ref: 'A3', type: 'docx', title: 'Plan.docx', url: null }), item({ ref: 'A4', type: 'pptx', title: 'Brand.pptx', url: null }),
    ])
    expect(p.show).toEqual([]); expect(p.logo).toBeNull()
    expect(p.look.map((i) => i.ref)).toEqual(['A4'])
    expect(p.notes).toEqual(['Report.pdf cannot be shown on a slide: only a JPG or PNG picture can.', 'acme.com cannot be used as the logo: only a JPG or PNG picture can.', 'Plan.docx has no look I can copy: a picture, a PowerPoint, a PDF or a website can give one.'])
  })
  it('a "look" from a photo means its look only: the photo itself is not also shown', () => {
    const p = resolveAttachmentUses([{ ref: 'A1', use: 'look' }], [item({ ref: 'A1' })])
    expect(p.show).toEqual([]); expect(p.look).toHaveLength(1)
  })
  it('describes an attachment for the model on one line, its kind in words', () => {
    expect(describeItem(item({ ref: 'A1', title: 'Shop | front\nview' }))).toBe('A1 | photo | Shop front view')
    expect(describeItem(item({ ref: 'A2', pictureKind: 'chart', title: 'Q3' }))).toBe('A2 | picture of a chart | Q3')
    expect(describeItem(item({ ref: 'A3', type: 'pptx', pictureKind: null, title: 'Deck' }))).toBe('A3 | PowerPoint | Deck')
  })
})
