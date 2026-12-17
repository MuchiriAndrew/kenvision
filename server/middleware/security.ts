export default defineEventHandler((event) => {
  const url = getRequestURL(event)
  const path = url.pathname
  if(url.searchParams.has('preview')||url.searchParams.has('legacyPreview'))setHeader(event,'Cache-Control','private, no-store')
  if(useRuntimeConfig(event).public.staging)setHeader(event,'X-Robots-Tag','noindex, nofollow, noarchive')
  if (path.startsWith('/api/') && !['GET', 'HEAD', 'OPTIONS'].includes(event.method)) assertSameOrigin(event)
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  setHeader(event, 'X-Frame-Options', 'DENY')
  setHeader(event, 'Referrer-Policy', 'strict-origin-when-cross-origin')
  setHeader(event, 'Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  if (process.env.NODE_ENV === 'production') {
    setHeader(event, 'Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
    const media = new URL(useRuntimeConfig(event).public.payloadUrl).origin
    setHeader(event, 'Content-Security-Policy', `default-src 'self'; script-src 'self' 'unsafe-inline' https://plausible.io https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: ${media}; media-src 'self' ${media}; connect-src 'self' https://plausible.io https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'`)
  }
  if (path.startsWith('/portal') || path.startsWith('/api/auth') || path.startsWith('/api/portal') || path.startsWith('/api/applications') || path.startsWith('/api/collections')) setHeader(event, 'Cache-Control', 'private, no-store')
})
