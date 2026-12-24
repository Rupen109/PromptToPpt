import { auditCover } from './covers'
import { agendaRows, bigNumber, bodyBoxes, caseRows, chartWithTable, check, compareLedger, dataSheet, funnelRows, layers, matrixGrid, metricsBlocks, pictureBeside, pillarBlocks, pricingBlocks, quotation, roadmapBlocks, stepRows, swotGrid, tableFull, teamBlocks } from './drawers'
import type { Look } from './kit'
import { classicSet } from './set'

/** Round 16, Audit Committee (light): the finance and audit pack. The title in a charcoal bar, burgundy for the line that matters; everything in form boxes with shaded heads, figures set to the right, totals shaded, ratings filled. */
const L: Look = { panel: 'headed', mark: (i) => String(i + 1) }

export const SET = classicSet('aud', {
  'title-body': bodyBoxes(L),
  agenda: agendaRows(L),
  'split-image-text': pictureBeside(L, { side: 'right', w: 0.32 }),
  pillars: pillarBlocks(L),
  process: stepRows(L),
  timeline: stepRows(L, { marks: false }),
  roadmap: roadmapBlocks(L),
  comparison: compareLedger(L),
  metrics: metricsBlocks(L),
  'big-number': bigNumber(L, { photo: 'right' }),
  chart: chartWithTable(L, { head: 'shade', lines: 'grid' }),
  data: dataSheet({ head: 'main', lines: 'grid', zebra: true }, { kpis: 'top', tableFirst: true }),
  table: tableFull({ head: 'main', lines: 'grid', zebra: true, max: 28 }),
  funnel: funnelRows(L),
  matrix: matrixGrid(L),
  swot: swotGrid(L),
  pricing: pricingBlocks(L),
  team: teamBlocks(L),
  'case-study': caseRows(L, { side: 'right' }),
  architecture: layers(L),
  quote: quotation({ align: 'left', rules: true, photo: 'left' }),
  quiz: check(L, { cols: 1 }),
}, auditCover)
