import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import Link from 'next/link'
import { LegalPage, SupportMail } from '@/components/legal/LegalPage'

export const metadata: Metadata = withShare({
  title: 'Shipping and delivery policy',
  description: 'SlidesDone is an online service, so nothing physical is shipped. How and when a paid plan or credit top-up reaches your account, and what to do if it does not.',
  alternates: { canonical: '/shipping' },
})

/**
 * Payment providers (Razorpay, for domestic and international card activation) ask every merchant for a shipping policy, even when nothing is shipped. This one states
 * what is true of the code: a plan or a top-up is applied to the account as soon as the payment is confirmed (services/api billing: checkout verify + webhook), and a
 * receipt e-mail is sent (lib/email-templates.ts "Payment received"). Added 2026-12-10 for the international activation request.
 */
export default function Page() {
  return (
    <LegalPage path="/shipping" title="Shipping and delivery policy" intro="SlidesDone is an online service used in your web browser. We do not sell or ship physical goods.">
      <h2 id="what">1. What you receive</h2>
      <ul>
        <li><strong>A paid plan</strong> (Pro, Gold or Premium, monthly or yearly): the plan&apos;s features and monthly credits on your SlidesDone account.</li>
        <li><strong>A credit top-up</strong>: extra credits added to your account.</li>
        <li>Everything is delivered digitally to the account you are signed in to. There is no shipping address, no shipping charge and no courier.</li>
      </ul>

      <h2 id="when">2. When it is delivered</h2>
      <ul>
        <li><strong>At once:</strong> as soon as your payment is confirmed by our payment provider, Razorpay, the plan or credits are applied to your account. This usually takes a few seconds.</li>
        <li>We send a <strong>receipt by e-mail</strong> to your account&apos;s address with the plan or credits, the amount and the payment reference.</li>
        <li>You can see your plan, credits and payment history at any time under <strong>Plan and billing</strong> in the editor.</li>
        <li>Renewals of a subscription are applied the same way on each renewal date.</li>
        <li>A plan paid once (in US dollars, through PayPal) is delivered for its month or year from the moment of payment; if you add time to a running plan, the new time starts when the current time ends.</li>
      </ul>

      <h2 id="where">3. Where we deliver</h2>
      <p>The service can be used from any country where it is available, on a computer, tablet or phone with an up-to-date web browser and an internet connection. Presentations you export (on plans that include export) are downloaded to your device.</p>

      <h2 id="problems">4. If something does not arrive</h2>
      <ul>
        <li>If your payment went through but your plan or credits do not appear within <strong>1 hour</strong>, write to <SupportMail /> (or use the <Link href="/support">contact form</Link>) with the payment reference from your bank or Razorpay. We reply within 2 working days.</li>
        <li>If we cannot deliver what you paid for, we refund the payment in full, as set out in our <Link href="/refunds">cancellation and refund policy</Link>.</li>
      </ul>

      <h2 id="contact">5. Contact us</h2>
      <p>Questions about delivery: <SupportMail /> or the <Link href="/support">contact form</Link>.</p>
    </LegalPage>
  )
}
