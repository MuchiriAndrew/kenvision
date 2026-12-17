/** Keeps query permalinks and original media URLs working without WordPress. */
export default defineEventHandler(async (event) => {
  const url = getRequestURL(event), path = url.pathname
  if (event.method !== 'GET' && event.method !== 'HEAD') return
  const id = ['p', 'page_id', 'attachment_id', 'wpdmdl'].map((key) => url.searchParams.get(key)).find((x) => x && /^\d{1,10}$/.test(x))
  const isUpload = /^\/(?:kenwp\/|new\/|old_website\/)?wp-content\/uploads\//.test(path)
  const search = path === '/' ? url.searchParams.get('s') : null
  if (search) return sendRedirect(event, `/library?${new URLSearchParams({ search: search.slice(0, 150) })}`, 302)
  if (!id && !isUpload) return
  const file = async (query: Record<string, string>) => (await publicCms(event, `/api/legacy-assets?${new URLSearchParams({ depth: '1', limit: '1', ...query })}`)).docs || []
  try {
    if (id) {
      const doc = await findLegacy(event, 'sourceId', id)
      if (doc) {
        const download = url.searchParams.has('wpdmdl') && doc.downloads?.[0]?.file?.url
        return download ? sendRedirect(event, cmsFile(event, download), 302) : sendRedirect(event, encodeURI(doc.redirectTo || doc.path), 301)
      }
      const asset = (await file({ 'where[sourceId][equals]': id }))[0]?.file
      if (asset?.url) return sendRedirect(event, cmsFile(event, asset.url), 302)
      throw createError({ statusCode: 404, statusMessage: 'Original content not found' })
    }
    let wanted: string
    try { wanted = decodeURIComponent(path) } catch { throw createError({ statusCode: 404, statusMessage: 'Original file not found' }) }
    let found = (await file({ 'where[path][equals]': wanted }))[0]
    if (!found) {
      // Any other size of the same picture ("photo-300x200.jpg") is served by the copy we kept.
      const stem = (value: string) => value.replace(/(?:-\d+x\d+|-scaled)+(?=\.\w+$)/, '').toLowerCase(), base = stem(wanted)
      found = (await file({ 'where[path][contains]': base.replace(/\.\w+$/, ''), limit: '20' })).find((x: any) => stem(x.path) === base)
    }
    if (found?.file?.url) return sendRedirect(event, cmsFile(event, found.file.url), 302)
    throw createError({ statusCode: 404, statusMessage: 'Original file not found' })
  } catch (e: any) { if (e.statusCode === 404) throw e; throw createError({ statusCode: 503, statusMessage: 'Original content is temporarily unavailable' }) }
})
