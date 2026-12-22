import { Check, Loader2 } from '@prompttoppt/ui/icons'
import { useEntitlements } from '@/lib/entitlements'

/**
 * The calm full-page loader of a payment: while the secure window is being opened, and, after the person has paid, until the new plan, credits and titles are on screen
 * (a payment is done when the plan is switched on, not when Razorpay's window closes). Mounted once (main.tsx); `setPayment` from lib/entitlements drives it.
 */
export function PaymentOverlay() {
  const { payment } = useEntitlements()
  if (!payment) return null
  const confirming = payment.stage === 'confirming'
  return (
    <div role="status" aria-live="polite" data-testid="payment-overlay" className="fixed inset-0 z-[90] grid place-items-center bg-white/90 p-6 backdrop-blur-sm">
      <div className="w-full max-w-sm text-center">
        <Loader2 aria-hidden size={40} className="mx-auto text-primary motion-safe:animate-spin" />
        <h2 className="mt-5 font-heading text-xl font-bold">{confirming ? `Confirming your payment…` : `Opening secure checkout…`}</h2>
        <p className="mt-2 text-sm text-slate-600">
          {confirming ? `We are switching on ${payment.what} and adding your credits. This takes a few seconds: please keep this page open.` : `${payment.what}. Your payment window opens in a moment.`}
        </p>
        {!confirming && payment.lines.length > 0 && (
          <ul className="mt-4 space-y-1 text-left text-sm text-slate-700">
            {payment.lines.map((l) => <li key={l} className="flex items-start gap-1.5"><Check aria-hidden size={16} className="mt-0.5 shrink-0 text-green-700" />{l}</li>)}
          </ul>
        )}
      </div>
    </div>
  )
}
