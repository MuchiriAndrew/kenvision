import { createError, getHeader, getRequestIP, setHeader, type H3Event } from 'h3'
const buckets = new Map<string, { count: number; expires: number }>()
/** The site runs behind Nginx, which always sets X-Real-IP itself. Without it every visitor would share one allowance. */
const visitor = (event: H3Event) => getHeader(event, 'x-real-ip') || getRequestIP(event) || 'unknown'
/** Fixed windows with bounded storage for this single-instance deployment. */
export function rateLimit(event: H3Event, name: string, limit: number, windowMs: number, identity?: string) {
  const now = Date.now()
  for (const [key, value] of buckets) if (value.expires <= now) buckets.delete(key)
  const key = `${name}:${identity || visitor(event)}`
  let bucket = buckets.get(key)
  if (!bucket) {
    if (buckets.size >= 10000) buckets.delete(buckets.keys().next().value!)
    bucket = { count: 0, expires: now + windowMs }; buckets.set(key, bucket)
  }
  bucket.count++
  if (bucket.count > limit) {
    setHeader(event, 'Retry-After', Math.ceil((bucket.expires - now) / 1000))
    throw createError({ statusCode: 429, statusMessage: 'Too many requests. Please try again later.' })
  }
}
