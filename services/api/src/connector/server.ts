import { McpServer } from '@modelcontextprotocol/server'
import { env } from '../env.ts'
import type { Caller } from './access.ts'
import { registerCard } from './card.ts'
import { ICON } from './icon.ts'
import { DECKS_WRITE } from './sign-in.ts'
import { register } from './tool.ts'
import { changeDesignTool, updateSlides } from './tools/change.ts'
import { createPresentation } from './tools/create.ts'
import { copyPresentation, downloadPresentation, sharePresentation, stopSharing } from './tools/give.ts'
import { findDesigns, getPresentation, listBrandKits, listPresentations } from './tools/read.ts'
import { drawPresentation, showPresentation } from './tools/show.ts'

/**
 * The tools an app can use for one person. A tool only describes itself and calls the same functions the website's routes call (src/decks, src/export):
 * no rules, limits or queries of its own. An app the person allowed only to look is not shown the tools that change something.
 * There is no tool that deletes a presentation: that stays with the person, in SlidesDone.
 */
export function connectorServer(caller: Caller): McpServer {
  const server = new McpServer({ name: 'slidesdone', title: 'SlidesDone', version: '1.0.0', websiteUrl: env.WEB_URL, icons: [ICON] })
  register(server, 'list_presentations', listPresentations, caller)
  register(server, 'get_presentation', getPresentation, caller)
  register(server, 'show_presentation', showPresentation, caller)
  register(server, 'find_designs', findDesigns, caller)
  register(server, 'list_brand_kits', listBrandKits, caller)
  register(server, 'download_presentation', downloadPresentation, caller)
  register(server, 'draw_presentation', drawPresentation, caller)
  if (caller.scopes.has(DECKS_WRITE)) {
    register(server, 'create_presentation', createPresentation, caller)
    register(server, 'update_slides', updateSlides, caller)
    register(server, 'change_design', changeDesignTool, caller)
    register(server, 'copy_presentation', copyPresentation, caller)
    register(server, 'share_presentation', sharePresentation, caller)
    register(server, 'stop_sharing', stopSharing, caller)
  }
  registerCard(server)
  return server
}
