'use client'
import React, { useState } from 'react'
import { Feedback, useAdminAction } from './Actions'
export const ConfirmPaymentButton = () => {
  const action = useAdminAction()
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState('')
  const [code, setCode] = useState('')
  const [currency, setCurrency] = useState('KES')
  const [paidAt, setPaidAt] = useState(new Date().toISOString().slice(0, 10))
  const [reason, setReason] = useState('')
  const [reject, setReject] = useState(false)
  if (!action.id || !action.allowed) return null
  const status = action.data?.status
  if (status === 'confirmed')
    return (
      <div className="kv-admin-action">
        <h3>Payment confirmed</h3>
        <p>This application has already been confirmed and portal access granted.</p>
      </div>
    )
  if (!['awaiting-payment', 'payment-submitted', 'new'].includes(String(status))) return null
  const mpesaCode = code || String(action.data?.mpesaCode || '')
  return (
    <section className="kv-admin-action">
      <h3>Confirm payment &amp; grant access</h3>
      <p>
        Match the M-Pesa payment before confirming. Confirmation creates the student account, class
        booking and payment record.
      </p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)}>
          Review payment
        </button>
      ) : (
        <>
          <div className="kv-admin-action__fields">
            <label>
              Amount received
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <label>
              Currency
              <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                <option value="KES">KES</option>
                <option value="USD">USD</option>
              </select>
            </label>
            <label>
              M-Pesa confirmation code
              <input
                value={mpesaCode}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                required
                autoComplete="off"
              />
            </label>
            <label>
              Payment date
              <input
                type="date"
                value={paidAt}
                onChange={(e) => setPaidAt(e.target.value)}
                required
              />
            </label>
          </div>
          <div className="kv-admin-action__buttons">
            <button
              type="button"
              disabled={
                action.busy || !amount || Number(amount) <= 0 || !mpesaCode.trim() || !paidAt
              }
              onClick={() =>
                action.run(`/api/applications/${action.id}/confirm`, {
                  amount: Number(amount),
                  currency,
                  mpesaCode: mpesaCode.trim(),
                  paidAt: new Date(paidAt).toISOString(),
                })
              }
            >
              {action.busy ? 'Saving…' : 'Confirm payment & grant access'}
            </button>
            <button
              className="kv-secondary"
              type="button"
              disabled={action.busy}
              onClick={() => setReject(!reject)}
            >
              Reject payment
            </button>
            <button
              className="kv-secondary"
              type="button"
              disabled={action.busy}
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
          </div>
          {reject && (
            <div className="kv-admin-action__fields">
              <label>
                Reason for rejection
                <textarea value={reason} onChange={(e) => setReason(e.target.value)} required />
              </label>
              <div>
                <button
                  type="button"
                  disabled={action.busy || !reason.trim()}
                  onClick={() =>
                    action.run(`/api/applications/${action.id}/reject`, { reason: reason.trim() })
                  }
                >
                  Confirm rejection
                </button>
              </div>
            </div>
          )}
        </>
      )}
      <Feedback message={action.message} failed={action.failed} />
    </section>
  )
}
