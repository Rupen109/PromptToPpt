/**
 * Small and data-free (safe in any bundle): where a 3D icon's or a sticker's picture is served, and the looks. The catalogues (index.ts) are big and load on demand.
 */
export const LOOKS_3D = ['color', 'clay', 'gradient', 'premium'] as const
export type Look3d = (typeof LOOKS_3D)[number]
export const LOOK_3D_LABEL: Record<Look3d, string> = { color: 'Colour', clay: 'Clay', gradient: 'Gradient', premium: 'Glass' }
export type IconKind = 'line' | '3d' | 'sticker'

/** bump when the picture files change (browsers and the export cache keep them a long time) */
export const ICON_ART_VERSION = 1

/** where a 3D icon's or a sticker's picture is served (the website's own files, never the source's servers) */
export function iconPictureUrl(kind: '3d' | 'sticker', id: string, look: Look3d = 'color', base = 'https://slidesdone.app'): string {
  const b = base.replace(/\/$/, '')
  return kind === '3d' ? `${b}/icons3d/${id}-${LOOKS_3D.includes(look) ? look : 'color'}.webp?v=${ICON_ART_VERSION}` : `${b}/stickers/${id}.webp?v=${ICON_ART_VERSION}`
}
