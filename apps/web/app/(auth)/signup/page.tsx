import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import { AuthForm } from '@/components/auth/AuthForm'
import { AuthShell } from '@/components/auth/AuthShell'

export const metadata: Metadata = withShare({
  title: 'Sign up',
  robots: { index: false, follow: false }, // auth pages should not be indexed
  alternates: { canonical: '/signup' },
})

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; email?: string; error?: string; from?: string }> }) {
  const { next, email, error, from } = await searchParams
  return (
    <AuthShell mode="signup">
      <AuthForm mode="signup" next={next} {...(from && /^blog-[a-z0-9-]{1,85}$/i.test(from) ? { source: from.toLowerCase() } : {})} failed={error === 'google' || error === 'microsoft' ? error : undefined} {...(email && email.length < 200 ? { defaultEmail: email } : {})} />
    </AuthShell>
  )
}
