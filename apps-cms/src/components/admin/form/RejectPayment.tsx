'use client'
import React, { useEffect, useState } from 'react'
import { canSend, REJECTION_REASONS, rejectionMessage } from '../../../lib/rejection'
import { firstName } from '../../../lib/text'
import { Choices, Dialog, Problem, reloadWith, send, TextInput, useAction } from '../ui/kit'

/** PAY-4 to PAY-6. */
export const RejectPayment = ({
  id,
  name,
  amount,
  total,
  currency,
  confirmed,
  onClose,
}: {
  id: number | string
  name: string
  amount: string
  total: number
  currency: string
  confirmed: boolean
  onClose: () => void
}) => {
  const [phone, setPhone] = useState('')
  const [ready, setReady] = useState(false)
  const [reason, setReason] = useState('Not found in our account')
  const [written, setWritten] = useState<string | null>(null)
  const { busy, error, run } = useAction()
  useEffect(() => {
    send('/globals/site-settings?depth=0', undefined, 'GET')
      .then((settings) => setPhone(settings.trainingPhone || settings.phone || ''))
      .catch(() => undefined)
      .finally(() => setReady(true))
  }, [])
  const details = { name, currency, amount: total, phone }
  const message = written ?? rejectionMessage(reason, details)
  const first = firstName(name) || 'the student'
  return (
    <Dialog onClose={onClose} title={`Reject ${name ? `${name}’s` : 'this'} payment of ${amount}?`}>
      {confirmed ? (
        <p>
          They lose their place in this class, and portal access if it is their only class. They get the
          message below by email.
        </p>
      ) : (
        <p>Their place stays unconfirmed, and they get the message below by email.</p>
      )}
      <Choices
        label="Why are you rejecting it?"
        onChange={(next) => {
          setReason(next)
          setWritten(null)
        }}
        options={Object.keys(REJECTION_REASONS).map((value) => ({ value, label: value }))}
        value={reason}
      />
      <TextInput
        help={
          reason === 'Something else'
            ? 'Add your own words before it goes.'
            : 'You can change this before it goes.'
        }
        label={`Message to ${first}`}
        onChange={setWritten}
        rows={9}
        value={ready ? message : ''}
      />
      <Problem>{error}</Problem>
      <div className="kv-buttons">
        <button
          className="kv-b1 kv-b1--danger"
          disabled={busy || !ready || !canSend(reason, message, details)}
          onClick={() =>
            void run(async () => {
              const { emailFailed } = await send(`/payments/${id}/reject`, { reason, message })
              if (emailFailed)
                reloadWith(`Payment rejected, but the email to ${first} could not be sent. Send it again, or call them.`, 'warning')
              else reloadWith(`Payment rejected. ${firstName(name) || 'The student'} has been told.`)
            })
          }
          type="button"
        >
          Reject and send
        </button>
        <button className="kv-b2" onClick={onClose} type="button">
          Keep the payment
        </button>
      </div>
    </Dialog>
  )
}
