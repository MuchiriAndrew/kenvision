import type { H3Event } from 'h3'

export function legacyPath(input: string) {
  let path: string
  try { path = decodeURIComponent(input) } catch { throw createError({ statusCode: 400, statusMessage: 'Invalid URL path' }) }
  if (!path.startsWith('/') || path.startsWith('//') || /[\\\x00-\x1f?#]/.test(path) || path.length > 2048) throw createError({ statusCode: 400, statusMessage: 'Invalid URL path' })
  path = path.replace(/\/+$/, '') || '/'
  return path === '/' || /\.[a-z0-9]{2,5}$/i.test(path) ? path : path + '/'
}

const CARD = ['title', 'path', 'excerpt', 'template', 'featuredImage', 'publishedAt', 'badge', 'details']
const published = { 'where[published][equals]': 'true', 'where[redirectTo][exists]': 'false' }
/** Minute-precise "now" would defeat the five-minute CMS cache. */
const now = () => new Date(Math.floor(Date.now() / 300000) * 300000).toISOString()
export const listLegacy = (event: H3Event, query: Record<string, string | number>) => {
  const params = new URLSearchParams({ depth: '1', limit: '24', ...published, ...Object.fromEntries(Object.entries(query).map(([k, v]) => [k, String(v)])) })
  for (const field of CARD) params.set(`select[${field}]`, 'true')
  return publicCms(event, `/api/legacy-content?${params}`)
}
export const legacyCard = (doc: any) => ({
  title: doc.title, path: doc.path, excerpt: doc.excerpt, template: doc.template, publishedAt: doc.publishedAt, badge: doc.badge,
  image: doc.featuredImage?.url ? { url: doc.featuredImage.sizes?.card?.url || doc.featuredImage.url, alt: '' } : null,
  startsAt: doc.details?.startsAt, endsAt: doc.details?.endsAt, fee: doc.details?.fee, venue: doc.details?.venue,
})
export const upcomingLegacy = async (event: H3Event) =>
  (await listLegacy(event, { 'where[template][equals]': 'event', 'where[details.endsAt][greater_than]': now(), sort: 'details.startsAt', limit: 200 })).docs.map(legacyCard)

/** The old shop listed most courses, and their leaflets, as several near-identical entries. Each is listed once; every address still opens. */
export async function courseCatalogue(event: H3Event, page: number, template = 'course', size = 24) {
  const { docs } = await listLegacy(event, { 'where[template][equals]': template, sort: 'title', limit: 600 })
  const best = new Map<string, any>(), score = (x: any) => (x.details?.fee ? 4 : 0) + (x.featuredImage ? 2 : 0) + (x.excerpt ? 1 : 0)
  for (const doc of docs) { const key = doc.title.toLowerCase().replace(/\b(?:skills?|training|course|certificate|the|and)\b|[^a-z0-9]/g, ''), kept = best.get(key); if (!kept || score(doc) > score(kept)) best.set(key, doc) }
  const unique = [...best.values()], totalPages = Math.max(1, Math.ceil(unique.length / size)), current = Math.min(page, totalPages)
  return { docs: unique.slice((current - 1) * size, current * size), totalDocs: unique.length, page: current, totalPages }
}

const COMMON = new Set('and the for with skills skill training course courses installation systems system maintenance repair practical management basic using hands master class specialist program programme certificate technology techniques 2024 2025 2026 2027 2028'.split(' '))
const subject = (title: string) => new Set(title.toLowerCase().replace(/burglar/g, 'intruder').replace(/fencing/g, 'fence').split(/[^a-z0-9]+/).filter((x) => x.length > 2 && !COMMON.has(x)))
/** Sessions teaching the same subject, judged by the distinctive words in their titles. */
export function sameSubject<T extends { title: string; path: string }>(title: string, path: string, items: T[]): T[] {
  const own = subject(title)
  return items.filter((item) => {
    if (item.path === path) return false
    const other = subject(item.title), shared = [...other].filter((x) => own.has(x)).length
    return shared > 0 && shared >= Math.ceil(Math.min(own.size, other.size, 4) / 2) && (shared > 1 || Math.min(own.size, other.size) === 1)
  })
}

export async function findLegacy(event: H3Event, field: 'path' | 'sourceId', value: string, preview = false) {
  const params = new URLSearchParams({ [`where[${field}][equals]`]: value, limit: '1', depth: '2', 'select[body]': 'false', 'select[originalExcerpt]': 'false', 'select[importHash]': 'false' })
  for (const name of ['title', 'path', 'template', 'published']) params.set(`populate[legacy-content][${name}]`, 'true')
  for (const name of ['slug', 'status', 'state', 'published', 'startsAt', 'endsAt', 'registrationDeadline', 'seatLimit', 'archivedAt']) params.set(`populate[intakes][${name}]`, 'true')
  if (!preview) params.set('where[published][equals]', 'true')
  return (await publicCms(event, `/api/legacy-content?${params}`, preview)).docs?.[0] || null
}

/** Where WordPress would have sent an address that has no record of its own. */
export async function guessLegacy(event: H3Event, input: string): Promise<string | null> {
  let path = input.replace(/\/{2,}/g, '/').replace(/^\/(?:kenwp|new|old_website|index\.php)(?=\/)/, '')
  if (/^\/(?:sitemap_index|wp-sitemap|sitemap-\w+|[\w-]+-sitemap\d*)\.xml$/.test(path)) return '/sitemap.xml'
  const paged = path.match(/^(.*?\/)page\/(\d{1,4})\/$/)
  if (paged) { path = paged[1]!; if (Number(paged[2]) > 1) { const base = await resolve(path); return base && `${base}?page=${paged[2]}` } }
  path = path.replace(/(?:feed(?:\/(?:atom|rss2?|rdf))?|amp|embed|ical|trackback|comment-page-\d+)\/$/, '')
  if (/^\/events\/(?:\d{4}-\d{2}(?:-\d{2})?|today|list|month|week|day)\//.test(path)) return '/events/'
  path = path.replace(/^(\/event\/[^/]+\/)\d{4}-\d{2}-\d{2}\/(?:\d+\/)?$/, '$1')
  if (/^\/(?:19|20)\d{2}\/(?:\d{1,2}\/){0,2}$/.test(path)) return '/blog/'
  if (path !== input) { const found = await resolve(path); if (found) return found }
  return bySlug(path)

  async function resolve(value: string) {
    const doc = await findLegacy(event, 'path', value)
    return doc ? doc.redirectTo || doc.path : bySlug(value)
  }
  async function bySlug(value: string) {
    const slug = value.split('/').filter(Boolean).pop()?.toLowerCase() || ''
    if (slug.length < 4 || /^\d+$/.test(slug) || /\.[a-z0-9]{2,5}$/.test(slug)) return null
    const { docs } = await listLegacy(event, { 'where[path][contains]': `/${slug}`, 'where[template][not_equals]': 'topic', sort: '-publishedAt', limit: 100 })
    const last = (doc: any) => doc.path.split('/').filter(Boolean).pop().toLowerCase()
    const match = docs.find((x: any) => last(x) === slug) || (slug.length > 7 && docs.find((x: any) => last(x).startsWith(slug)))
    return match && match.path !== input ? match.path : null
  }
}
export const cmsFile = (event: H3Event, url?: string) => !url ? '' : url.startsWith('/') ? `${useRuntimeConfig(event).public.payloadUrl}${url}` : url
