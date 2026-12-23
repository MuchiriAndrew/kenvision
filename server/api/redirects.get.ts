/** Old addresses and where they lead now, set in the CMS or kept when a page address changes. */
export default defineEventHandler(async (event) => {
  const { docs } = await publicCms(event, '/api/redirects?limit=1000&depth=1&sort=createdAt')
  const list: Record<string, string> = {}
  for (const { from, to } of docs || []) {
    const page = to?.reference?.value
    const target = to?.type === 'reference' ? page?.slug && (page.slug === 'home' ? '/' : `/${page.slug}`) : to?.url
    if (typeof from === 'string' && typeof target === 'string' && /^(\/(?!\/)|https?:\/\/)/.test(target)) list[from.replace(/\/+$/, '') || '/'] = target
  }
  return list
})
