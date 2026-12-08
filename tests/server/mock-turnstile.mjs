// Loaded explicitly into the disposable integration server; never imported by application code.
const originalFetch = globalThis.fetch
const site = new URL(process.env.NUXT_PUBLIC_SITE_URL)
globalThis.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
    const values = new URLSearchParams(init?.body)
    return new Response(JSON.stringify({ success: values.get('response') === 'integration-valid-token', hostname: site.hostname }), {headers:{'content-type':'application/json'}})
  }
  return originalFetch(input, init)
}
