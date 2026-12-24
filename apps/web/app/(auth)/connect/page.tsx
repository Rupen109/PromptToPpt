import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { ConnectProblem } from '@/components/auth/AllowApp'
import { AuthShell } from '@/components/auth/AuthShell'
import { afterLoginUrl, askAgainUrl } from '@prompttoppt/api-client'
import { API_URL, SITE_URL } from '@/lib/env'

export const metadata: Metadata = { title: 'Connect an app', robots: { index: false, follow: false } }

/** The first stop when another app asks for access: log in (or sign up) as always, then back here, then on to the Allow page. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams
  const again = askAgainUrl(q, API_URL)
  if (!again) return <AuthShell mode="login"><ConnectProblem /></AuthShell>
  redirect(q.ready ? again : `/login?next=${encodeURIComponent(afterLoginUrl(q, SITE_URL))}`)
}
