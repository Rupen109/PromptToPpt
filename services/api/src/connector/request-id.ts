import { createHash } from 'node:crypto'

/** Apps send a call again when the answer is lost. What they ask for is the request's identity: the same thing asked twice is done once, with nothing for the app to remember. */
export const requestIdFor = (...what: unknown[]) => `app:${createHash('sha256').update(JSON.stringify(what)).digest('hex').slice(0, 48)}`
