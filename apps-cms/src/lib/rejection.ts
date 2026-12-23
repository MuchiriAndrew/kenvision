import { firstName, money } from './text'

/** PAY-4 and PAY-5. The texts are the design's; Kenvision still has to agree them. */
export const REJECTION_REASONS: Record<string, string> = {
  'Not found in our account':
    'We could not find your payment of {amount} using the code you sent. Please check the code and send it again.',
  'Wrong amount':
    'The amount we received does not match the fee for your class. Please call us so we can sort out the difference.',
  'Code already used':
    'The payment code you sent has already been used for another booking. Please send us the code for this payment.',
  'Something else': '',
}
type Details = { name: string; currency?: string | null; amount?: number | null; phone?: string | null }
export const rejectionMessage = (reason: string, details: Details) =>
  [
    `Hello ${firstName(details.name)},`,
    (REJECTION_REASONS[reason] || '').replace('{amount}', money(details.currency, details.amount)),
    `Your place is not confirmed yet.${details.phone ? ` Call us on ${details.phone} if you need help.` : ''}`,
    'Kenvision Techniks',
  ].join('\n\n')
/** "Something else" needs the staff member's own words before it can go. */
export const canSend = (reason: string, message: string, details: Details) =>
  reason in REJECTION_REASONS &&
  Boolean(message.trim()) &&
  (reason !== 'Something else' ||
    message.replace(/\s+/g, ' ').trim() !==
      rejectionMessage(reason, details).replace(/\s+/g, ' ').trim())
