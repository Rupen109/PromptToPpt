import { boardCover } from './covers'
import { agendaRows, axisLine, bigNumber, bodyLead, caseRows, chartSide, check, compareBlocks, dataSheet, funnelBars, layers, matrixGrid, metricsCross, pictureBeside, pillarBlocks, pricingBlocks, quotation, roadmapBlocks, stepLine, swotGrid, tableFull, teamRows } from './drawers'
import type { Look } from './kit'
import { classicSet } from './set'

/** Round 16, Board Paper (light): white and navy, serif headings, a strong line and a hairline under every title. The first point of a page is its message; the rest is a ruled register. */
const L: Look = { panel: 'ruled', mark: (i) => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][i] ?? String(i + 1) }

export const SET = classicSet('brd', {
  'title-body': bodyLead(L),
  agenda: agendaRows(L),
  'split-image-text': pictureBeside(L, { side: 'right', w: 0.36 }),
  pillars: pillarBlocks(L),
  process: stepLine,
  timeline: axisLine,
  roadmap: roadmapBlocks(L),
  comparison: compareBlocks(L),
  metrics: metricsCross,
  'big-number': bigNumber(L, { photo: 'left' }),
  chart: chartSide(L, { side: 'right' }),
  data: dataSheet({ head: 'none', lines: 'rows' }, { kpis: 'side' }),
  table: tableFull({ head: 'none', lines: 'rows' }),
  funnel: funnelBars(L, { align: 'left' }),
  matrix: matrixGrid(L),
  swot: swotGrid(L),
  pricing: pricingBlocks(L),
  team: teamRows(L),
  'case-study': caseRows(L, { side: 'left' }),
  architecture: layers(L),
  quote: quotation({ align: 'left', rules: true, photo: 'right' }),
  quiz: check(L, { cols: 1 }),
}, boardCover)
