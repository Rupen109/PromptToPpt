/**
 * The pure maths of finding chart-like objects among the shapes a PDF page paints (boxes in page space, points). No DOM, no pdf.js: tested in node.
 * See pdf-graphics.ts for what is an object and what stays in the background.
 */
interface Box { x: number; y: number; w: number; h: number }

export interface GraphicsOptions {
  /** two drawn shapes closer than this share of the page's width belong together */
  gap: number
  /** fewest shapes that make an object */
  minShapes: number
  /** an object must cover at least / at most this share of the page */
  minShare: number
  maxShare: number
  /** a shape this big a share of the page is the page's own colour, never part of an object */
  pageShare: number
}
export const GRAPHICS: GraphicsOptions = { gap: 0.02, minShapes: 3, minShare: 0.02, maxShare: 0.7, pageShare: 0.5 }

const touches = (a: Box, b: Box, g: number): boolean => a.x - g <= b.x + b.w && b.x - g <= a.x + a.w && a.y - g <= b.y + b.h && b.y - g <= a.y + a.h
const union = (a: Box, b: Box): Box => { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y } }

/** group painted shapes that touch (or nearly) into objects; keep the groups that look like a chart or a diagram. `shapes` and the result are in page space. */
export function clusterGraphics(shapes: Box[], pw: number, ph: number, o: GraphicsOptions = GRAPHICS): Box[] {
  const gap = o.gap * pw
  const usable = shapes.filter((s) => s.w > 0 && s.h > 0 && (s.w * s.h) / (pw * ph) < o.pageShare)
  // a shape that runs off the page's edge is the page's own furniture (a side panel, a frame), not part of a chart
  const inside = usable.filter((s) => s.x > 1 && s.y > 1 && s.x + s.w < pw - 1 && s.y + s.h < ph - 1)
  const groups: { box: Box; n: number }[] = []
  for (const s of inside) {
    const hit = groups.filter((g) => touches(g.box, s, gap))
    if (!hit.length) { groups.push({ box: s, n: 1 }); continue }
    const first = hit[0]!
    for (const g of hit.slice(1)) { first.box = union(first.box, g.box); first.n += g.n; groups.splice(groups.indexOf(g), 1) }
    first.box = union(first.box, s); first.n += 1
  }
  // merging can make two groups touch that did not before: one more pass
  for (let again = true; again;) {
    again = false
    for (let i = 0; i < groups.length && !again; i++) for (let j = i + 1; j < groups.length; j++) {
      if (touches(groups[i]!.box, groups[j]!.box, gap)) { groups[i] = { box: union(groups[i]!.box, groups[j]!.box), n: groups[i]!.n + groups[j]!.n }; groups.splice(j, 1); again = true; break }
    }
  }
  return groups
    .filter((g) => g.n >= o.minShapes && (g.box.w * g.box.h) / (pw * ph) >= o.minShare && (g.box.w * g.box.h) / (pw * ph) <= o.maxShare)
    .map((g) => g.box)
    .sort((a, b) => a.y - b.y || a.x - b.x)
}

