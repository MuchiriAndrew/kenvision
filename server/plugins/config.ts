export default defineNitroPlugin(() => {
  const config = useRuntimeConfig()
  if (process.env.NODE_ENV === 'production' && !config.cmsFormSecret) throw new Error('CMS_FORM_SECRET is required in production.')
  if (process.env.NODE_ENV === 'production' && !config.turnstileSecret) console.warn('Turnstile is not configured: protected form and sign-in submissions remain unavailable. Public pages and CMS remain accessible.')
})
