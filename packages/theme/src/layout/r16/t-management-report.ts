import { reportCover } from './covers'
import { agendaRows, bigNumber, bodyRows, caseColumns, chartUnder, check, compareLedger, dataSheet, dateHeads, funnelBars, layers, matrixGrid, metricsRows, pictureBeside, pillarBlocks, pricingBlocks, quotation, roadmapChevrons, stepChevrons, swotColumns, tableFull, teamBlocks } from './drawers'
import type { Look } from './kit'
import { classicSet } from './set'

/** Round 16, Management Report (light): the consulting report. White and teal, the message as the title, hairlines with a short start in the accent, chevrons for work in steps, the meaning of a chart in a strip under it. */
const L: Look = { panel: 'hair', mark: (i) => String(i + 1).padStart(2, '0') }

export const SET = classicSet('rpt', {
  'title-body': bodyRows(L),
  agenda: agendaRows(L, { cols: 2 }),
  'split-image-text': pictureBeside(L, { side: 'left', w: 0.42 }),
  pillars: pillarBlocks(L),
  process: stepChevrons,
  timeline: dateHeads,
  roadmap: roadmapChevrons,
  comparison: compareLedger(L),
  metrics: metricsRows(L),
  'big-number': bigNumber(L, { photo: 'right', plate: true }),
  chart: chartUnder(L),
  data: dataSheet({ head: 'shade', lines: 'rows' }, { kpis: 'top' }),
  table: tableFull({ head: 'shade', lines: 'rows' }),
  funnel: funnelBars(L, { align: 'centre' }),
  matrix: matrixGrid(L),
  swot: swotColumns(L),
  pricing: pricingBlocks(L),
  team: teamBlocks(L),
  'case-study': caseColumns(L),
  architecture: layers(L),
  quote: quotation({ align: 'left', rules: false, photo: 'left' }),
  quiz: check(L, { cols: 2 }),
}, reportCover)
