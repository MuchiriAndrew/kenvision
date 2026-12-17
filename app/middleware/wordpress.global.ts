/** Pages built into the site win over the imported page that used to live at the same address. */
const NATIVE = /^\/(?:api|_nuxt|portal|apply|login|set-password|payment|confirmation|verify|library|schedule)(?:\/|$)|^\/(?:about|contact|services|corporate|policies)?\/?$/
export default defineNuxtRouteMiddleware(async (to) => {
  const current = useState<any>('legacy-document', () => null)
  if (NATIVE.test(to.path)) { current.value = null; return }
  const key = to.query.legacyPreview
  const doc = await $fetch<any>('/api/legacy', { query: { path: to.path, ...(to.query.page ? { page: to.query.page } : {}), ...(typeof key === 'string' ? { preview: key } : {}) } })
  if (doc?.redirectTo && doc.redirectTo !== to.path) {
    const [path, search] = doc.redirectTo.split('?')
    // Campaign tags on shared links survive the redirect.
    return navigateTo({ path, query: { ...to.query, ...Object.fromEntries(new URLSearchParams(search || '')) } }, { redirectCode: 301 })
  }
  current.value = doc?.path ? doc : null
})
