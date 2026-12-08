import type { PoolSet, PoolVariant } from './kit'
import { LISTS } from './lists'
import { DATA } from './data'
import { PEOPLE } from './people'

/** every shared pool composition, by slide type then name (the groups are written separately; a name is unique across all of them) */
const GROUPS: PoolSet[] = [LISTS, DATA, PEOPLE]
export const POOL_VARIANTS: Record<string, Record<string, PoolVariant>> = {}
for (const g of GROUPS) for (const [layout, set] of Object.entries(g)) {
  for (const name of Object.keys(set)) if (POOL_VARIANTS[layout]?.[name]) throw new Error(`pool composition ${layout}/${name} is defined twice`)
  POOL_VARIANTS[layout] = { ...(POOL_VARIANTS[layout] ?? {}), ...set }
}
// process and timeline draw the same steps: one pool composition serves both
for (const [name, v] of Object.entries(POOL_VARIANTS['process'] ?? {})) POOL_VARIANTS['timeline'] = { ...(POOL_VARIANTS['timeline'] ?? {}), [name]: v }
export type { Mood, PoolVariant } from './kit'
export { POOL_COVERS } from './covers'
