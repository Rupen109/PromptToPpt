import type { CategoryId } from '@prompttoppt/theme'
import CATALOG from './template-catalog.generated.json'

/**
 * The template catalogue as the GALLERY needs it: names, taglines, categories, free or Pro (newest first), as a small file made by `pnpm templates:thumbs`
 * (lib/template-catalog.generated.json; packages/theme/src/templates/thumbs.test.ts fails when it is out of date). A client component must read this, not `@prompttoppt/theme`:
 * importing the theme package into the browser's code brings the whole template engine (about 600 KB compressed) with it, even for a page that only lists names.
 */
export interface CatalogCategory { id: CategoryId; name: string; blurb: string }
export interface CatalogDesign { id: string; name: string; tagline: string; category: CategoryId; premium: boolean }
export const CATALOG_CATEGORIES = CATALOG.categories as CatalogCategory[]
export const CATALOG_DESIGNS = CATALOG.designs as CatalogDesign[]
export type { CategoryId }
