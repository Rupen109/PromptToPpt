import type { Metadata } from 'next'
import { AllowApp, ConnectProblem } from '@/components/auth/AllowApp'
import { AuthShell } from '@/components/auth/AuthShell'
import { afterLoginUrl, returnsTo, signedRequest, vouchedBy } from '@prompttoppt/api-client'
import { SITE_URL } from '@/lib/env'

export const metadata: Metadata = { title: 'Allow access', robots: { index: false, follow: false } }

const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : undefined)

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams
  const request = signedRequest(q)
  const clientId = one(q.client_id)
  const goesTo = returnsTo(one(q.redirect_uri))
  return (
    <AuthShell mode="login">
      {request && clientId && goesTo
        ? <AllowApp request={request} clientId={clientId} scopes={(one(q.scope) ?? '').split(' ').filter(Boolean)} goesTo={goesTo} vouchedBy={vouchedBy(clientId)} switchUrl={`/login?next=${encodeURIComponent(afterLoginUrl(q, SITE_URL))}`} />
        : <ConnectProblem />}
    </AuthShell>
  )
}
