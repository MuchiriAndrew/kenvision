const TYPES: Record<string, string> = { post: 'article', article: 'article', course: 'course', event: 'event', download: 'download' }
export default defineEventHandler(async (event) => {
  const q = getQuery(event), search = typeof q.search === 'string' ? q.search.trim().slice(0, 150) : ''
  try {
    const result = await listLegacy(event, {
      page: Math.min(1000, Math.max(1, Math.floor(Number(q.page)) || 1)), sort: '-publishedAt',
      'where[template][in]': TYPES[String(q.type)] || 'article,course,event,download,page',
      ...(search ? { 'where[title][like]': search } : {}),
    })
    return { docs: result.docs.map(legacyCard), page: result.page, totalPages: result.totalPages, totalDocs: result.totalDocs, hasPrevPage: result.hasPrevPage, hasNextPage: result.hasNextPage }
  } catch { throw createError({ statusCode: 503, statusMessage: 'Content library is temporarily unavailable' }) }
})
