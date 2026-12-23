'use client'
import { useFormFields } from '@payloadcms/ui'
import React from 'react'
import { formatWhen } from '../../../lib/dates'
import { money } from '../../../lib/text'
import { Chip } from '../ui/kit'

const WORDS: Record<string, string> = {
  succeeded: 'Paid',
  pending: 'Waiting for payment',
  processing: 'Waiting for payment',
  failed: 'Failed',
  cancelled: 'Cancelled',
  expired: 'Expired',
  reversed: 'Reversed',
  refunded: 'Refunded',
}
/** Payments started on the website. Staff read them and cannot change them. */
export const OnlinePayments = () => {
  const attempts = useFormFields(([fields]) => (fields.tumizi?.value as any)?.attempts as any[] | undefined)
  if (!attempts?.length) return null
  return (
    <section className="kv-card">
      <h3>Online payments</h3>
      <p className="kv-mute">Started by the student on the website.</p>
      <ul className="kv-rows">
        {[...attempts].reverse().map((attempt) => {
          const payment = attempt.payment || {}
          return (
            <li key={attempt.reference}>
              <div>
                <strong>{money('KES', attempt.amount)}</strong>{' '}
                <Chip>{attempt.review ? 'To confirm' : WORDS[payment.status] || 'Waiting for payment'}</Chip>
                <p className="kv-mute">
                  {[
                    attempt.method === 'paybill' ? 'Paybill' : 'M-Pesa prompt',
                    payment.mpesa_receipt_number && `Code ${payment.mpesa_receipt_number}`,
                    attempt.createdAt && formatWhen(attempt.createdAt),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {attempt.review && <p>{attempt.review}</p>}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
