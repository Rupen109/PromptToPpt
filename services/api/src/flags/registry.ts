/** Typed registry of KNOWN feature flags. The DB (feature_flag) can override a flag's state, but never creates new keys. */
export interface FlagDef {
  description: string
  /** state when there is no DB row */
  default: boolean
}

export const FLAGS = {
  maintenance_mode: { description: 'Maintenance mode: new AI generation jobs and AI assistant/edit calls are refused with a friendly message. Everything else keeps working.', default: false },
  ai_assistant: { description: 'AI assistant and AI slide edits inside the editor.', default: true },
  assistant_v2: { description: 'The AI assistant runs the v2 pipeline (understand, resolve, do, check). Off = the old single-prompt assistant (fallback until v2 is signed off).', default: true },
  assistant_check: { description: 'Edit with AI checks its answer against the message before it is delivered (one cheap model call; a mismatch is planned once more). Off = delivered unchecked.', default: false },
  image_generation: { description: 'AI picture generation (also needs IMAGES_ENABLED in the server environment).', default: true },
  mcp_connector: { description: 'Claude and ChatGPT can connect to a SlidesDone account (sign-in for other apps and the /mcp address). Off = both answer "not found".', default: false },
  exports: { description: 'Exporting presentations (PPTX, PDF, images, HTML).', default: true },
  credit_rollover: { description: 'Unused plan credits carry over to the next month of the same plan, up to two months of credits (owner 2026-12-18). Off until the 2027-01-01 re-pricing; bought credits never expire either way.', default: false },
  /** DEVELOPMENT ONLY: on by default outside production, off in production (and kept off there until a provider is APPROVED in code, media/bg-providers.ts, even if this is turned on) until a commercially approved model or provider is chosen. */
  background_removal: { description: 'Background removal editor (DEVELOPMENT ONLY: not available in production until a commercially approved model or provider is chosen).', default: process.env['NODE_ENV'] !== 'production' },
} as const satisfies Record<string, FlagDef>

export type FlagKey = keyof typeof FLAGS
export const FLAG_KEYS = Object.keys(FLAGS) as FlagKey[]
export const isFlagKey = (k: string): k is FlagKey => Object.hasOwn(FLAGS, k)
