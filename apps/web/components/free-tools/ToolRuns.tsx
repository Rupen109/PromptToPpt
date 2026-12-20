'use client'

import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react'
import type { FreeToolId, FreeToolStep } from '@prompttoppt/validation/free-tool-runs'
import { toolIdOf, trackToolRun } from '@/lib/track-tool'

const ToolContext = createContext<FreeToolId | undefined>(undefined)

/** ToolShell puts this around the tool, so a tool knows which page it is (a tool used on two pages, like the text-outline tool, counts for the page it is on) without being told. */
export function ToolRuns({ path, children }: { path: string; children: ReactNode }) {
  const tool = useMemo(() => toolIdOf(path), [path])
  return <ToolContext.Provider value={tool}>{children}</ToolContext.Provider>
}

/**
 * For a tool component: `const count = useToolRuns()`, then `count('run')` when its result appears and `count('use')` when the visitor takes it (download, copy, "Make slides").
 * See lib/track-tool.ts; the counts are anonymous and the owner reads them in the dashboard.
 */
export function useToolRuns(): (step: FreeToolStep) => void {
  const tool = useContext(ToolContext)
  return useCallback((step: FreeToolStep) => trackToolRun(tool, step), [tool])
}
