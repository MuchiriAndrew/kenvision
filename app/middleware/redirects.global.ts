/** Runs before the pages themselves, so an address that has moved leads to the new one. */
export default defineNuxtRouteMiddleware(async (to) => {
  const list = useState<Record<string, string> | null>('redirects', () => null)
  // A redirect list that cannot be read must not take the whole site down.
  list.value ??= await $fetch<Record<string, string>>('/api/redirects').catch(() => null)
  const from = to.path.replace(/\/+$/, '') || '/', target = list.value?.[from]
  if (!target || target.replace(/\/+$/, '') === from) return
  if (/^https?:/.test(target)) return navigateTo(target, { redirectCode: 301, external: true })
  const url = new URL(target, 'http://x')
  return navigateTo({ path: url.pathname, query: { ...to.query, ...Object.fromEntries(url.searchParams) }, hash: url.hash }, { redirectCode: 301 })
})
