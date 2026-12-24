import { officialCover } from './covers'
import { agendaRows, bigNumber, bodyClauses, caseRows, chartUnder, check, compareBlocks, dataSheet, funnelRows, layers, matrixGrid, metricsBlocks, pictureBeside, pillarBlocks, pricingBlocks, quotation, roadmapBlocks, stepRows, swotGrid, tableFull, teamBlocks, verticalDates } from './drawers'
import type { Look } from './kit'
import { classicSet } from './set'

/** Round 16, Official Briefing (light): the page of an institution. A double line at the head of every page, the title centred, clauses numbered and ruled, tables with every line drawn; maroon and ink only. */
const L: Look = { panel: 'boxed', mark: (i) => `${i + 1}.` }

export const SET = classicSet('ofc', {
  'title-body': bodyClauses(L),
  agenda: agendaRows(L),
  'split-image-text': pictureBeside(L, { side: 'left', w: 0.38 }),
  pillars: pillarBlocks(L),
  process: stepRows(L),
  timeline: verticalDates,
  roadmap: roadmapBlocks(L),
  comparison: compareBlocks(L),
  metrics: metricsBlocks(L),
  'big-number': bigNumber(L, { photo: 'right', centre: true }),
  chart: chartUnder(L),
  data: dataSheet({ head: 'shade', lines: 'grid', line: 'main' }, { kpis: 'top' }),
  table: tableFull({ head: 'shade', lines: 'grid', line: 'main' }),
  funnel: funnelRows(L),
  matrix: matrixGrid(L),
  swot: swotGrid(L),
  pricing: pricingBlocks(L),
  team: teamBlocks(L),
  'case-study': caseRows(L, { side: 'left' }),
  architecture: layers(L),
  quote: quotation({ align: 'center', rules: false }),
  quiz: check(L, { cols: 1 }),
}, officialCover)
