import { statusCover } from './covers'
import { agendaTiles, bigNumber, bodyRows, caseColumns, chartSide, check, compareBlocks, dataSheet, funnelBars, layers, matrixGrid, metricsBlocks, milestones, pictureBeside, pillarRows, pricingBlocks, quotation, roadmapGantt, stepBoxes, swotRows, tableFull, teamRows } from './drawers'
import type { Look } from './kit'
import { classicSet } from './set'

/** Round 16, Project Status (dark): the operations review on charcoal. A band down the left edge marks every title; rows and tiles with a bar at their edge, milestones on an axis, a schedule on a grid, and red, amber and green used for status words only. */
const L: Look = { panel: 'strip', mark: (i) => String(i + 1) }

export const SET = classicSet('sts', {
  'title-body': bodyRows(L),
  agenda: agendaTiles(L),
  'split-image-text': pictureBeside(L, { side: 'left', w: 0.34 }),
  pillars: pillarRows(L),
  process: stepBoxes(L),
  timeline: milestones,
  roadmap: roadmapGantt(L),
  comparison: compareBlocks(L),
  metrics: metricsBlocks(L, { cols: 2 }),
  'big-number': bigNumber(L, { photo: 'left', plate: true }),
  chart: chartSide(L, { side: 'left' }),
  data: dataSheet({ head: 'shade', lines: 'rows' }, { kpis: 'side', tableFirst: true }),
  table: tableFull({ head: 'shade', lines: 'grid' }),
  funnel: funnelBars(L, { align: 'right' }),
  matrix: matrixGrid(L),
  swot: swotRows(L),
  pricing: pricingBlocks(L),
  team: teamRows(L),
  'case-study': caseColumns(L),
  architecture: layers(L),
  quote: quotation({ align: 'left', rules: true, photo: 'right' }),
  quiz: check(L, { cols: 2 }),
}, statusCover)
