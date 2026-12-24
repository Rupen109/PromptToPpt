import { describe, expect, it } from 'vitest'
import { ElementDrawing } from './SlideCanvas'
import { fontStack } from './fonts'

const theme = { colors: { primary: '#111111', onPrimary: '#ffffff', surface: '#eeeeee', secondary: '#888888', textPrimary: '#000000', textSecondary: '#555555', background: '#ffffff' }, fonts: { heading: 'Lora', body: 'Source Serif 4' }, radius: 0 } as never
type N = { type?: unknown; props: Record<string, unknown> & { children?: unknown } }
const walk = (n: unknown, out: N[] = []): N[] => { if (n && typeof n === 'object' && 'props' in (n as object)) { out.push(n as N); walk((n as N).props.children, out) } else if (Array.isArray(n)) n.forEach((x) => walk(x, out)); return out }
const draw = (o: object) => walk(ElementDrawing({ el: { id: 't', type: 'table', x: 0, y: 0, width: 800, height: 300, zIndex: 1, opacity: 1, rotation: 0, header: ['A'], rows: [['1']], ...o } as never, theme, slide: {} as never, play: false }))
const cell = (o: object) => draw(o).find((n) => n.type === 'td')!.props['style'] as Record<string, unknown>

describe('table lines and font names on screen', () => {
  it('no colour = no lines; a colour alone = the full grid, as before; rows = only the lines between the rows', () => {
    expect(Object.keys(cell({})).filter((k) => k.startsWith('border'))).toEqual([])
    for (const o of [{}, { borderLines: 'grid' }]) expect(cell({ borderColor: '#112233', ...o })['border']).toBe('2px solid #112233')
    const rows = cell({ borderColor: '#112233', borderLines: 'rows' })
    expect([rows['borderTop'], rows['borderBottom'], rows['border']]).toEqual(['2px solid #112233', '2px solid #112233', undefined])
  })
  it('a family name is always in quotes: "Source Serif 4" without them is not valid CSS, and the table fell back to Times', () => {
    expect(fontStack('Source Serif 4')).toBe("'Source Serif 4', system-ui, sans-serif")
    const fonts = draw({}).map((n) => (n.props['style'] as Record<string, unknown> | undefined)?.['fontFamily']).filter(Boolean)
    expect(fonts).toEqual([fontStack('Source Serif 4'), fontStack('Lora')])
  })
})
