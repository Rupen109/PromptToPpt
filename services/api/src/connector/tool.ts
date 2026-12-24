import type { McpServer } from '@modelcontextprotocol/server'
import { z } from 'zod'
import { noteServerError } from '../alerts/watch.ts'
import { ConflictError, GateError } from '../billing/errors.ts'
import type { OpenDeck } from '../decks/change.ts'
import { ContentProblem } from '../decks/content-problem.ts'
import { ownLatest } from '../decks/read.ts'
import { env } from '../env.ts'
import { logEvent } from '../lib/log.ts'
import type { Caller } from './access.ts'
import { CARD_URI } from './card.ts'
import { readable } from './slides.ts'
import { countCall } from './use.ts'

/** A refusal the app is meant to read and act on (a deck that is not there, a request still running). */
export class ToolRefusal extends Error {}

export const deckId = z.string().min(1).max(64).describe('The presentation id, from list_presentations or create_presentation')
export const notFound = () => new ToolRefusal('There is no presentation with that id in this account. Use list_presentations to find it.')
/** One of this person's own decks, or a refusal the app can act on. */
export async function openDeck(id: string, userId: string): Promise<OpenDeck> {
  const deck = await ownLatest(id, userId)
  if (deck === 'missing') throw notFound()
  if (deck === 'unreadable') throw new ToolRefusal('This presentation could not be read. The person can open it in SlidesDone.')
  return { id, userId, doc: deck.doc, revision: deck.revision }
}

export const editorUrl = (deckId: string) => `${env.EDITOR_URL}/edit/${deckId}`

export interface Tool<I extends z.ZodType, O extends z.ZodType> {
  title: string
  description: string
  input: I
  output: O
  /** what the tool does to the person's account, told to the app honestly: it decides whether the person is asked first. `replaces` = something they have is changed or taken out */
  changes: 'nothing' | 'adds' | 'replaces'
  /** the same call twice leaves the same result as once */
  repeatable: boolean
  /** it reaches people outside this account (a public link) */
  public?: true
  /** where the chat can show it, the answer comes with the preview card (card.ts), which draws the deck of the answer's `id` */
  card?: true
  /** only the card calls it, never the assistant */
  forCard?: true
  run: (input: z.output<I>, caller: Caller) => Promise<z.input<O>>
}
export const tool = <I extends z.ZodType, O extends z.ZodType>(t: Tool<I, O>) => t

/**
 * Plan limits, in words fit for any app: what is not included and where to look, never an offer (OpenAI allows no plans or upgrades inside ChatGPT, docs/MCP_PLAN.md §2).
 */
function planLimit(e: GateError): string {
  const limit = e.details?.['limit']
  switch (e.details?.['feature']) {
    case 'slides': return `This person's SlidesDone plan allows up to ${limit} slides in a presentation. Write it with ${limit} slides or fewer.`
    case 'premiumTemplates': return 'That design is not part of this person\'s SlidesDone plan. Choose one that find_designs returns.'
    case 'brand': return 'Brand kits are not part of this person\'s SlidesDone plan. Leave the brand kit out and choose a design with find_designs.'
    case 'livePreview': return 'Sharing with a link is not part of this person\'s SlidesDone plan. They can still open and edit it in SlidesDone.'
    case 'advancedSharing': return 'A link that ends by itself is not part of this person\'s SlidesDone plan. Leave expiresInDays out: the link then works until it is turned off with stop_sharing.'
    case 'export': return 'Downloading a file is not part of this person\'s SlidesDone plan. The presentation can still be opened, edited and presented with its link.'
    default: return e.code === 'LIMIT_REACHED' ? `This person has reached a limit of their SlidesDone account (${limit !== undefined ? `${limit} presentations` : 'presentations'}). Their account page shows it: ${env.WEB_URL}` : 'This is not part of the person\'s SlidesDone plan.'
  }
}

/** Registers one tool: says why something was refused in words the app can act on, hides everything unexpected, and logs the tool, result and time, never the person's words. */
export function register<I extends z.ZodType, O extends z.ZodType>(server: McpServer, name: string, t: Tool<I, O>, caller: Caller) {
  const call = async (input: unknown) => {
    const t0 = Date.now()
    const log = (result: string) => {
      logEvent(result === 'failed' ? 'error' : 'info', 'connector_call', { tool: name, result, ms: Date.now() - t0, app: caller.clientId.slice(0, 200) })
      if (!t.forCard) countCall(caller.clientId, name, result)
    }
    const refuse = (text: string) => ({ content: [{ type: 'text' as const, text }], isError: true })
    try {
      const out = await t.run(input as z.output<I>, caller)
      log('ok')
      return { content: [{ type: 'text' as const, text: t.forCard ? 'Drawn in the preview card.' : JSON.stringify(out) }], structuredContent: out as Record<string, unknown> }
    } catch (e) {
      if (e instanceof ContentProblem) { log('to_correct'); return refuse(`Nothing was saved. Correct this and call ${name} again:\n${e.problems.join('\n')}`) }
      if (e instanceof ConflictError) { log('changed_since'); return refuse('Nothing was saved: this presentation was changed since you read it. Call get_presentation again, look at what is there now, and make your change to that.') }
      if (e instanceof GateError) { log(e.code); return refuse(planLimit(e)) }
      if (e instanceof ToolRefusal) { log('refused'); return refuse(e.message) }
      log('failed')
      noteServerError() // (the app gets an ordinary answer, not a 500: the owner's alert must hear of it all the same)
      logEvent('error', 'connector_failed', { tool: name, error: (e as Error).name, detail: (e as Error).message.slice(0, 300) })
      return refuse('Something went wrong at SlidesDone. Please try again in a moment.')
    }
  }
  server.registerTool(name, {
    title: t.title, description: t.description, inputSchema: readable(t.input), outputSchema: t.output,
    annotations: { readOnlyHint: t.changes === 'nothing', destructiveHint: t.changes === 'replaces', idempotentHint: t.repeatable, openWorldHint: !!t.public },
    ...(t.card || t.forCard ? { _meta: { ui: { ...(t.card ? { resourceUri: CARD_URI } : {}), visibility: t.forCard ? ['app'] : ['model', 'app'] }, ...(t.card ? { 'ui/resourceUri': CARD_URI /* (the older name of the same thing) */ } : {}) } } : {}),
  }, call as never)
}
