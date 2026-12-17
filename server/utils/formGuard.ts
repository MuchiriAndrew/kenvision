import { createError, type H3Event } from 'h3'
export const formHeaders = (event: H3Event) => ({ 'x-kenvision-form-secret': String(useRuntimeConfig(event).cmsFormSecret || '') })
export async function guardForm(event: H3Event, body: any, name = 'public-form') {
  // Phones on one mobile network, or a class on the same Wi-Fi, share an address. Turnstile stops bots.
  rateLimit(event, name, 20, 10 * 60 * 1000)
  // Honeypots return success to bots, without creating a record or sending mail.
  if (typeof body?.website === 'string' && body.website.trim()) return false
  const config = useRuntimeConfig(event)
  if (!config.turnstileSecret) {
    if (process.env.NODE_ENV === 'production') throw createError({ statusCode: 503, statusMessage: 'Form protection is unavailable.' })
    return true
  }
  if (typeof body?.turnstileToken !== 'string' || body.turnstileToken.length > 2048) throw createError({ statusCode: 400, statusMessage: 'Complete the verification and try again.' })
  let result: any
  try {
    result = await $fetch<any>('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret: String(config.turnstileSecret), response: body.turnstileToken }) })
  } catch { throw createError({ statusCode: 503, statusMessage: 'Verification is unavailable. Please try again.' }) }
  if (!result?.success || (result.hostname && result.hostname !== new URL(config.public.siteUrl).hostname)) throw createError({ statusCode: 400, statusMessage: 'Verification failed. Please try again.' })
  return true
}
