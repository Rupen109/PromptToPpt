/**
 * Drawn graphics of a PDF page that belong together (the bars, grid lines and axis of a chart; a diagram; a table's cells) found as ONE object each, so PDF → PowerPoint can
 * put each on the slide as a picture of its own instead of baking it into the slide's background (where moving the background moved the chart with it).
 *
 * `clusterGraphics` (pdf-graphics-core.ts) is pure maths on boxes (page space, points), tested in node. `findGraphics` reads the page's drawing operators (pdf.js) and feeds it.
 * Not graphics: a path as big as the page (the page colour), a lone shape (a card, a panel, a bullet: it stays part of the background), and groups too small to be
 * an object (a row of dots). Pictures (photos) are found elsewhere (pdf-editor/pictures.ts).
 */
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { multiply, userToPageMatrix, type Matrix } from './pdf-editor/geometry'
import type { Box, Geom } from './pdf-editor/model'
import { GRAPHICS, clusterGraphics } from './pdf-graphics-core'
export { GRAPHICS, clusterGraphics }
export type { GraphicsOptions } from './pdf-graphics-core'

const share = (b: Box, pw: number, ph: number) => (b.w * b.h) / (pw * ph)
const meet = (a: Box, b: Box): Box | null => {
  const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y), w = Math.min(a.x + a.w, b.x + b.w) - x, h = Math.min(a.y + a.h, b.y + b.h) - y
  return w > 0 && h > 0 ? { x, y, w, h } : null
}
const iouOf = (a: Box, b: Box): number => { const m = meet(a, b); return m ? (m.w * m.h) / (a.w * a.h + b.w * b.h - m.w * m.h) : 0 }

interface Painted { kind: 'shape' | 'image'; box: Box }

/**
 * Walks the page's drawing operators and reports every painted shape (fills and strokes of paths) and every drawn image, in page space, each cut to what the page
 * SHOWS: a picture that is cropped by a frame (a photo that fills a rounded card is drawn far bigger than the card and clipped to it) is reported as the card's
 * part of it, not as the whole image. Clip paths themselves paint nothing.
 */
async function walk(pdf: PDFDocumentProxy, src: number, geom: Geom): Promise<Painted[]> {
  const { OPS } = await import('pdfjs-dist')
  const page = await pdf.getPage(src + 1)
  try {
    const ol = await page.getOperatorList()
    const filled = new Set<number>([OPS.fill, OPS.eoFill, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke])
    const stroked = new Set<number>([OPS.stroke, OPS.closeStroke, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke])
    const out: Painted[] = []
    let ctm: Matrix = userToPageMatrix(geom)
    let clip: Box | null = null
    const stack: { ctm: Matrix; clip: Box | null }[] = []
    let clipNext = false, lineWidth = 1
    const bounds = (pts: [number, number][]): Box => {
      const [m0, m1, m2, m3, e, f] = ctm
      const xs = pts.map(([px, py]) => m0 * px + m2 * py + e), ys = pts.map(([px, py]) => m1 * px + m3 * py + f)
      const x = Math.min(...xs), y = Math.min(...ys)
      return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
    }
    const shown = (b: Box): Box | null => (Number.isFinite(b.x + b.y + b.w + b.h) ? (clip ? meet(b, clip) : b) : null)
    for (let i = 0; i < ol.fnArray.length; i++) {
      const fn = ol.fnArray[i], a = ol.argsArray[i] as unknown[] | null
      if (fn === OPS.save) stack.push({ ctm, clip })
      else if (fn === OPS.restore) { const t = stack.pop(); if (t) { ctm = t.ctm; clip = t.clip } }
      else if (fn === OPS.transform && a) ctm = multiply(ctm, a as unknown as Matrix)
      else if (fn === OPS.paintFormXObjectBegin) { stack.push({ ctm, clip }); if (a?.[0]) ctm = multiply(ctm, a[0] as Matrix) }
      else if (fn === OPS.paintFormXObjectEnd) { const t = stack.pop(); if (t) { ctm = t.ctm; clip = t.clip } }
      else if (fn === OPS.setLineWidth && a) lineWidth = Number(a[0]) || 0
      else if (fn === OPS.clip || fn === OPS.eoClip) clipNext = true
      else if (fn === OPS.constructPath && a && a[2] && (a[2] as ArrayLike<number>).length >= 4) {
        const mm = a[2] as ArrayLike<number>
        const box = bounds([[mm[0]!, mm[1]!], [mm[2]!, mm[1]!], [mm[0]!, mm[3]!], [mm[2]!, mm[3]!]])
        if (clipNext) { clipNext = false; clip = clip ? (meet(clip, box) ?? { x: 0, y: 0, w: 0, h: 0 }) : box; continue }
        const op = Number(a[0])
        if (!filled.has(op) && !stroked.has(op)) continue
        const grow = stroked.has(op) ? (lineWidth * Math.hypot(ctm[0], ctm[1])) / 2 : 0
        const b = shown({ x: box.x - grow, y: box.y - grow, w: box.w + 2 * grow, h: box.h + 2 * grow })
        if (b) out.push({ kind: 'shape', box: b })
      } else if (a && (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject || fn === OPS.paintImageMaskXObject)) {
        // the image fills the unit square of the current matrix; only upright (or quarter-turned) pictures are offered
        const [m0, m1, m2, m3] = ctm
        const upright = Math.abs(m1) < Math.abs(m0) * 0.02 && Math.abs(m2) < Math.abs(m3) * 0.02
        const turned = Math.abs(m0) < Math.abs(m1) * 0.02 && Math.abs(m3) < Math.abs(m2) * 0.02
        if (!upright && !turned) continue
        const b = shown(bounds([[0, 0], [1, 0], [0, 1], [1, 1]]))
        if (b) out.push({ kind: 'image', box: b })
      }
    }
    return out
  } finally { page.cleanup() }
}

/** where the page paints shapes (fills and strokes of paths), in page space and cut to what is shown */
export async function paintedShapes(pdf: PDFDocumentProxy, src: number, geom: Geom): Promise<Box[]> {
  return (await walk(pdf, src, geom)).filter((p) => p.kind === 'shape').map((p) => p.box)
}

/**
 * The photos of a page as the page SHOWS them (a photo cropped by a frame is the frame's part of it), in page space. An image as big as the page is the page's own
 * picture (a scan, a deck saved as JPEGs), not a photo on it; one smaller than 1 % of the page is an icon or a bullet.
 */
export async function shownPictures(pdf: PDFDocumentProxy, src: number, geom: Geom, pw: number, ph: number): Promise<Box[]> {
  const out: Box[] = []
  for (const p of (await walk(pdf, src, geom)).filter((q) => q.kind === 'image')) {
    const b = meet(p.box, { x: 0, y: 0, w: pw, h: ph })
    if (!b || share(b, pw, ph) < 0.01 || share(b, pw, ph) >= 0.85 || out.some((q) => iouOf(q, b) > 0.9)) continue
    out.push(b)
  }
  return out.sort((a, b) => a.y - b.y || a.x - b.x)
}

/** the chart-like objects of a page (page space, points) */
export async function findGraphics(pdf: PDFDocumentProxy, src: number, geom: Geom, pw: number, ph: number): Promise<Box[]> {
  return clusterGraphics(await paintedShapes(pdf, src, geom), pw, ph)
}
