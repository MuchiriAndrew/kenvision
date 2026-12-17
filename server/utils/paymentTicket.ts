import { createHmac, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'
/** Turnstile tokens work once. A visitor who has passed the check gets a ticket to keep watching that one booking. */
const LIFETIME = 45 * 60 * 1000
const sign = (event: H3Event, reference: string, email: string, expires: number) =>
  createHmac('sha256', String(useRuntimeConfig(event).cmsFormSecret || '')).update(JSON.stringify(['payment-ticket', reference, email.trim().toLowerCase(), expires])).digest('hex')
export function paymentTicket(event: H3Event, reference: string, email: string) {
  const expires = Date.now() + LIFETIME
  return `${expires}.${sign(event, reference, email, expires)}`
}
export function validPaymentTicket(event: H3Event, reference: unknown, email: unknown, ticket: unknown) {
  if (!useRuntimeConfig(event).cmsFormSecret || typeof reference !== 'string' || typeof email !== 'string' || typeof ticket !== 'string') return false
  const [, expires, signature] = /^(\d{13})\.([a-f0-9]{64})$/.exec(ticket) || []
  if (!expires || !signature || Number(expires) < Date.now()) return false
  return timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(sign(event, reference, email, Number(expires)), 'hex'))
}
