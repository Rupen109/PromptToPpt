/**
 * The free tools that count their runs (2026-12-21). A tool is named by the last part of its address (/free-tools/<id>); the website and the API share this list, so a tool that is
 * added to one and not the other fails a test instead of being silently uncounted (apps/web/lib/track-tool.test.mjs).
 * What is counted per tool per day, nothing else: `run` = the tool produced its result, `use` = the visitor took it (downloaded, copied, or carried it into the editor).
 * No file, text, address, cookie or IP is stored.
 */
export const FREE_TOOL_IDS = [
  'pdf-to-ppt', 'pdf-to-presentation', 'pdf-to-jpg', 'pdf-editor', 'merge-pdf', 'split-pdf', 'organize-pdf', 'compress-pdf',
  'word-to-ppt', 'excel-to-ppt', 'chatgpt-to-ppt', 'gamma-to-ppt', 'notes-to-ppt', 'image-to-ppt', 'url-to-ppt',
  'text-to-ppt', 'youtube-to-ppt', 'video-to-ppt',
  'presentation-outline-generator', 'presentation-topic-generator', 'speaker-notes-generator', 'ppt-summarizer', 'sitemap-generator',
] as const
export type FreeToolId = (typeof FREE_TOOL_IDS)[number]

export const FREE_TOOL_STEPS = ['run', 'use'] as const
export type FreeToolStep = (typeof FREE_TOOL_STEPS)[number]
