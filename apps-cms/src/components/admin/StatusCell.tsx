import React from 'react'

const positive = new Set(['confirmed', 'active', 'completed', 'published', 'valid', 'paid', 'open'])
const attention = new Set([
  'new',
  'awaiting-payment',
  'payment-submitted',
  'pending',
  'pending-payment',
  'filling',
  'in-progress',
])
const negative = new Set([
  'rejected',
  'cancelled',
  'suspended',
  'revoked',
  'failed',
  'closed',
  'full',
])
export const StatusCell = ({ cellData }: { cellData?: unknown }) => {
  const status = typeof cellData === 'string' ? cellData : ''
  const tone = positive.has(status)
    ? 'positive'
    : attention.has(status)
      ? 'attention'
      : negative.has(status)
        ? 'negative'
        : 'neutral'
  return (
    <span className={`kv-status kv-status--${tone}`}>{status.replaceAll('-', ' ') || '—'}</span>
  )
}
