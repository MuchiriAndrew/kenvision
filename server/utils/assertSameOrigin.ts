import { createError, getHeader, type H3Event } from 'h3'
export function assertSameOrigin(event: H3Event) {
  const allowed = new URL(useRuntimeConfig(event).public.siteUrl).origin
  const source = getHeader(event, 'origin') || getHeader(event, 'referer')
  let valid = false
  try { valid = Boolean(source && new URL(source).origin === allowed) } catch {}
  if (!valid) throw createError({ statusCode: 403, statusMessage: 'Request origin is not allowed.' })
}
