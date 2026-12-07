/**
 * Where a new account came from: a blog call-to-action links to `/signup?from=blog-<article slug>`, and that tag is kept on the account, so the owner
 * can see which article brought which sign-ups. It is only ever a short tag in our own shape (never free text, never a URL, never anything about the person),
 * so whatever a client sends that is not that shape is dropped.
 */
const SHAPE = /^blog-[a-z0-9]+(?:-[a-z0-9]+)*$/

export function signupSource(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const v = raw.trim().toLowerCase()
  return v.length <= 90 && SHAPE.test(v) ? v : null
}
