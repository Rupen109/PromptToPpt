import type { ChartType } from '@prompttoppt/validation'
import type { ChartStart } from './toolbar-commands'

/**
 * The charts the Chart menu offers, in groups as PowerPoint's Insert Chart does: each a chart type and how it starts (several series, stacked or 100% bars, sideways, 3D, a line over
 * columns). Every one of them is a chart the screen, the PowerPoint file and the chart window already draw and edit (chart-style.ts); the gallery only starts them that way.
 * `testId`: the first six keep the ids the browser suites use.
 */
export interface ChartPreset { id: string; group: ChartGroup; label: string; chartType: ChartType; start?: ChartStart; testId: string }
export type ChartGroup = 'Column' | 'Bar' | 'Line' | 'Area' | 'Pie' | 'Scatter' | 'Combo'

export const CHART_PRESETS: readonly ChartPreset[] = [
  { id: 'column', group: 'Column', label: 'Column', chartType: 'bar', testId: 'chart-bar' },
  { id: 'column-clustered', group: 'Column', label: 'Clustered', chartType: 'bar', start: { series: 3 }, testId: 'chart-column-clustered' },
  { id: 'column-stacked', group: 'Column', label: 'Stacked', chartType: 'bar', start: { series: 3, stack: 'stacked' }, testId: 'chart-column-stacked' },
  { id: 'column-percent', group: 'Column', label: '100% stacked', chartType: 'bar', start: { series: 3, stack: 'percent' }, testId: 'chart-column-percent' },
  { id: 'column-3d', group: 'Column', label: '3D column', chartType: 'bar', start: { threeD: true }, testId: 'chart-column-3d' },
  { id: 'column-3d-clustered', group: 'Column', label: '3D clustered', chartType: 'bar', start: { series: 2, threeD: true }, testId: 'chart-column-3d-clustered' },
  { id: 'bar', group: 'Bar', label: 'Bar', chartType: 'bar', start: { horizontal: true }, testId: 'chart-bar-sideways' },
  { id: 'bar-clustered', group: 'Bar', label: 'Clustered', chartType: 'bar', start: { series: 3, horizontal: true }, testId: 'chart-bar-clustered' },
  { id: 'bar-stacked', group: 'Bar', label: 'Stacked', chartType: 'bar', start: { series: 3, horizontal: true, stack: 'stacked' }, testId: 'chart-bar-stacked' },
  { id: 'bar-percent', group: 'Bar', label: '100% stacked', chartType: 'bar', start: { series: 3, horizontal: true, stack: 'percent' }, testId: 'chart-bar-percent' },
  { id: 'line', group: 'Line', label: 'Line', chartType: 'line', testId: 'chart-line' },
  { id: 'line-multi', group: 'Line', label: 'Several lines', chartType: 'line', start: { series: 3 }, testId: 'chart-line-multi' },
  { id: 'area', group: 'Area', label: 'Area', chartType: 'area', testId: 'chart-area' },
  { id: 'area-multi', group: 'Area', label: 'Several areas', chartType: 'area', start: { series: 2 }, testId: 'chart-area-multi' },
  { id: 'pie', group: 'Pie', label: 'Pie', chartType: 'pie', testId: 'chart-pie' },
  { id: 'pie-3d', group: 'Pie', label: '3D pie', chartType: 'pie', start: { threeD: true }, testId: 'chart-pie-3d' },
  { id: 'doughnut', group: 'Pie', label: 'Doughnut', chartType: 'doughnut', testId: 'chart-doughnut' },
  { id: 'scatter', group: 'Scatter', label: 'Scatter (X, Y)', chartType: 'scatter', testId: 'chart-scatter' },
  { id: 'combo', group: 'Combo', label: 'Columns and a line', chartType: 'bar', start: { combo: true }, testId: 'chart-combo' },
  { id: 'combo-stacked', group: 'Combo', label: 'Stacked columns and a line', chartType: 'bar', start: { series: 3, stack: 'stacked', combo: true }, testId: 'chart-combo-stacked' },
]

export const CHART_GROUPS: readonly ChartGroup[] = ['Column', 'Bar', 'Line', 'Area', 'Pie', 'Scatter', 'Combo']
