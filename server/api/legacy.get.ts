const SECTION: Record<string, { title: string; path: string }> = {
  article: { title: 'Articles', path: '/blog/' }, topic: { title: 'Articles', path: '/blog/' },
  course: { title: 'Courses', path: '/products/' }, event: { title: 'Training dates', path: '/events/' }, download: { title: 'Downloads', path: '/user-services/' },
}
const text = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0*39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim()
const compare = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')

export default defineEventHandler(async (event) => {
  const query = getQuery(event), config = useRuntimeConfig(event)
  const preview = Boolean(config.payloadPreviewSecret) && query.preview === config.payloadPreviewSecret
  if (preview) setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const path = legacyPath(String(query.path || '/')), page = Math.min(1000, Math.max(1, Math.floor(Number(query.page)) || 1))
    const doc = await findLegacy(event, 'path', path, preview)
    if (!doc) {
      const single = path.match(/^\/([^/]+)\/$/)?.[1]
      if (single && (await publicCms(event, `/api/content-pages?${new URLSearchParams({ 'where[slug][equals]': single, 'where[_status][equals]': 'published', limit: '1', depth: '0', 'select[slug]': 'true' })}`)).docs?.length) return null
      const redirectTo = await guessLegacy(event, path)
      return redirectTo ? { redirectTo } : null
    }
    if (doc.redirectTo) return { redirectTo: doc.redirectTo }

    // Stored pages refer to files without a domain.
    let html = String(doc.bodyHtml || '').replace(/(["\s])\/api\/media\/file\//g, `$1${config.public.payloadUrl}/api/media/file/`), lead = String(doc.excerpt || '')
    if (lead) {
      // The introduction is often the opening paragraph; show it once.
      const intro = compare(lead.replace(/…$/, ''))
      for (const [whole, inner] of [...html.slice(0, 6000).matchAll(/<p>([\s\S]*?)<\/p>/g)].slice(0, 3)) {
        const opening = compare(text(inner!))
        if (opening === intro && html.trimStart().startsWith(whole)) html = html.replace(whole, '')
        else if (opening.startsWith(intro.slice(0, 70))) lead = ''
        else continue
        break
      }
    }
    const sections = [...html.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)].map((x) => ({ id: x[1]!, title: text(x[2]!) }))
    const topics = (doc.topics || []).filter((x: any) => x?.published && x.path !== doc.path).map((x: any) => ({ title: x.title, path: x.path, template: x.template }))
    const parents = doc.template === 'page' ? topics.filter((x: any) => x.template === 'page').sort((a: any, b: any) => a.path.length - b.path.length) : []

    const list = { 'where[topics][in]': doc.id }
    const [children, filed, listing, upcoming] = await Promise.all([
      doc.template === 'page' ? listLegacy(event, { ...list, 'where[template][equals]': 'page', sort: 'title', limit: 60 }) : null,
      doc.template === 'topic' ? listLegacy(event, { ...list, 'where[template][not_equals]': 'topic', sort: '-publishedAt', page }) : null,
      doc.listing === 'articles' ? listLegacy(event, { 'where[template][equals]': 'article', sort: '-publishedAt', page }) : doc.listing && doc.listing !== 'events' ? courseCatalogue(event, page, doc.listing === 'courses' ? 'course' : 'download') : null,
      ['event', 'course'].includes(doc.template) || doc.listing === 'events' ? upcomingLegacy(event) : null,
    ])
    const result = filed || listing
    let related: any[] = []
    if (doc.template === 'article') {
      const ids = (doc.topics || []).map((x: any) => x.id)
      const same = ids.length ? (await listLegacy(event, { 'where[topics][in]': ids.join(','), 'where[template][equals]': 'article', 'where[id][not_equals]': doc.id, sort: '-publishedAt', limit: 3 })).docs : []
      const latest = same.length < 3 ? (await listLegacy(event, { 'where[template][equals]': 'article', 'where[id][not_equals]': doc.id, sort: '-publishedAt', limit: 6 })).docs : []
      related = [...same, ...latest].filter((x, i, all) => all.findIndex((y) => y.path === x.path) === i).slice(0, 3).map(legacyCard)
    }
    const dates = doc.listing === 'events' ? [] : sameSubject(doc.title, doc.path, upcoming || []).slice(0, 6)
    if (doc.template === 'event' && !dates.length) related = (upcoming || []).filter((x: any) => x.path !== doc.path).slice(0, 3)

    const intake = doc.details?.intake
    const open = intake?.slug && ['open', 'filling'].includes(intake.status) && new Date(intake.startsAt).getTime() > Date.now() && !(intake.registrationDeadline && new Date(intake.registrationDeadline).getTime() < Date.now())
    const image = doc.featuredImage
    // Only published editorial fields are sent to the frontend. Import review notes remain in the CMS.
    return {
      id: doc.id, path: doc.path, title: doc.title, template: doc.template, published: doc.published, lead, html, sections,
      minutes: Math.max(1, Math.round(text(html).split(' ').length / 220)),
      publishedAt: doc.publishedAt, updatedAt: doc.updatedAt, badge: doc.badge, seo: doc.seo, excerpt: doc.excerpt,
      details: { startsAt: doc.details?.startsAt, endsAt: doc.details?.endsAt, fee: doc.details?.fee, venue: doc.details?.venue, address: doc.details?.address },
      apply: open ? `/apply/${intake.slug}` : null,
      image: image?.url ? { url: cmsFile(event, image.sizes?.content?.url || image.url), width: image.sizes?.content?.width || image.width, height: image.sizes?.content?.height || image.height, share: cmsFile(event, image.sizes?.og?.url || image.url) } : null,
      downloads: (doc.downloads || []).filter((x: any) => x.file?.url).map((x: any) => ({ label: x.label, url: cmsFile(event, x.file.url), size: x.file.filesize, type: String(x.file.filename || '').split('.').pop()?.toUpperCase() })),
      breadcrumbs: [{ title: 'Home', path: '/' }, ...(SECTION[doc.template] ? [SECTION[doc.template]!] : parents)],
      topics: doc.template === 'page' ? [] : topics.filter((x: any) => x.template === 'topic' && x.title.length <= 40 && !/^uncategori[sz]ed$/i.test(x.title)).filter((x: any, i: number, all: any[]) => all.findIndex((y) => y.title.toLowerCase() === x.title.toLowerCase()) === i).slice(0, 8),
      children: (children?.docs || []).map(legacyCard),
      listing: doc.listing, items: doc.listing === 'events' ? upcoming : result?.docs.map(legacyCard), total: result?.totalDocs, page: result?.page || 1, pages: result?.totalPages || 1,
      dates, related,
    }
  } catch (e: any) { if (e.statusCode === 400) throw e; throw createError({ statusCode: 503, statusMessage: 'This page is temporarily unavailable' }) }
})
