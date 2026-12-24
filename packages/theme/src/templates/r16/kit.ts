import type { ThemeStyle } from '@prompttoppt/validation'
/** Round 16: the same helpers as round 5 (SAMPLE note, speaker-notes helper, types), and the style every Classic Corporate row starts from */
export * from '../r5/kit'

const TYPES = ['title-body', 'agenda', 'split-image-text', 'pillars', 'process', 'timeline', 'roadmap', 'comparison', 'metrics', 'big-number', 'chart', 'data', 'table', 'funnel', 'matrix', 'swot', 'pricing', 'team', 'case-study', 'architecture', 'quote', 'quiz'] as const
/** plain page, no ornament, flat blocks, pictures in a rectangular frame, a quiet footer with the slide number; EVERY slide type drawn by the template's own set (layout/r16, names `<prefix>-<type>`) */
export const classic = (prefix: string, header: ThemeStyle['header'], bullet: ThemeStyle['bullet']): Partial<ThemeStyle> => ({
  decor: 'none', header, card: 'outline', photo: 'frame', footer: 'brand', bullet, headingWeight: 700, uppercaseHeadings: false, headingTracking: 0, titleBackground: 'surface', bodyBackground: 'solid',
  layouts: { title: `${prefix}-cover`, ...Object.fromEntries(TYPES.map((t) => [t, `${prefix}-${t}`])) },
})
