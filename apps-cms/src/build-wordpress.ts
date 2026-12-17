/**
 * Builds the final editorial records from the protected WordPress export. Offline and repeatable: nothing is written to the CMS.
 * Usage: tsx src/build-wordpress.ts source.json manifest.json assets.json output.json
 */
import fs from 'node:fs'
import { blockText, normalizeWordPress, textOf, type Block, type Context } from './lib/wordpress/normalize'
import { calmCase, clip, squash, tidyTitle, titleCase } from './lib/wordpress/text'

const [sourcePath, manifestPath, assetsPath, outputPath] = process.argv.slice(2)
if (!outputPath) throw new Error('Usage: tsx src/build-wordpress.ts source.json manifest.json assets.json output.json')
const read = (path: string) => JSON.parse(fs.readFileSync(path, 'utf8'))
const source = read(sourcePath), manifest = read(manifestPath), assets: any[] = read(assetsPath)
const posts = new Map<number, any>(source.posts.map((x: any) => [x.id, x]))
const meta = new Map<number, Record<string, string[]>>()
for (const m of source.metadata) { const all = meta.get(m.postId) || {}; (all[m.key] ||= []).push(m.value); meta.set(m.postId, all) }
const one = (id: number, key: string) => meta.get(id)?.[key]?.[0] || ''

// ---------------------------------------------------------------- routes
const norm = (value: string) => { const path = '/' + value.replace(/^\/+|\/+$/g, ''); return path === '/' || /\.[a-z0-9]{2,5}$/i.test(path) ? path : path + '/' }
const TEMPLATE: Record<string, string> = { post: 'article', page: 'page', al_product: 'course', product: 'course', tribe_events: 'event', event_listing: 'event', event: 'event', wpdmpro: 'download' }
/** Plugin screens with no content of their own: the link keeps working and lands on today's equivalent. */
const REDIRECT: Record<string, string> = {
  '/home-page/': '/', '/contact-us-2/': '/contact', '/home-page/you-are-here/partners/terms-conditions/': '/contact',
  '/tickets-order/': '/schedule', '/tickets-checkout/': '/schedule', '/booking/': '/schedule', '/booking-details/': '/schedule', '/events/my-bookings/': '/portal', '/home-page/you-are-here/course-order/': '/schedule', '/home-page/you-are-here/check-out/': '/schedule', '/training-programs/2025-course-fee-charges/cart/': '/schedule', '/training-programs/2025-course-fee-charges/lp-checkout/': '/schedule',
  '/home-page/you-are-here/my-account/': '/portal', '/home-page/lp-profile/': '/portal', '/user-profile/': '/portal', '/purchases/': '/portal', '/rm_login/': '/login', '/register/': '/login', '/login/': '/login',
  '/events/locations/': '/contact', '/venues/': '/contact', '/events/categories/': '/events/', '/events/tags/': '/events/', '/all-events/': '/events/', '/event-types/': '/events/', '/submit-event/': '/events/', '/performers/': '/events/', '/event-organizers/': '/about', '/etn_category/': '/events/', '/etn-tags/': '/events/', '/course-galley/scheduled-events/': '/events/',
  '/instructors/': '/about', '/instructor/': '/about', '/become_a_teacher/': '/contact', '/term_conditions/': '/home-page/you-are-here/terms-and-conditions/',
  '/training-programs/2025-course-fee-charges/': '/course-galley/shop/', '/shop/': '/course-galley/shop/', '/cart/': '/schedule', '/checkout/': '/schedule', '/my-account/': '/portal', '/author/adminken/': '/blog/', '/product/': '/products/', '/download/': '/user-services/', '/event/': '/events/', '/events/list/': '/events/', '/events/month/': '/events/', '/organizer/': '/about', '/venue/': '/contact', '/feed/': '/blog/',
  '/training-programs/alternative-power-equipment-maintenance-skills/generator-synchronization-ups-management-skills-training/': '/training-programs/alternative-power-equipment-maintenance-skills/yr-2026-generator-synchronization-ups-management-skills-training/',
  '/3d-flip-book/electronic-records-management-skills/': '/products/electronic-records-management-skills-a-certificate-course-2/', '/3d-flip-book/intruder-burglar-alarm-skills/': '/training-programs/intruder-burglar-alarm-installation-management-skills/', '/3d-flip-book/electric-fencing-practitioner-training/': '/products/practical-electric-fencing-specialist-2/', '/3d-flip-book/car-key-programming-and-locksmithing-skills/': '/download/auto-locksmith-key-programming-skills/', '/3d-flip-book/fire-detectionsuppression-and-alarm-system-installation-skills/': '/download/fire-detection-suppression-alarm-system-installation/', '/3d-flip-book/car-engine-diagnostics-skills/': '/product/car-engine-diagnostics-skills/',
  '/products/sample-product-page/': '/products/', '/product-table/new-table/': '/products/',
  '/event-organizer/': '/about', '/event-organizer/kenvision-techniks/': '/about',
}
const TITLES: Record<string, string> = { 'Confusing CCTV technologies – "orgy"\'.. Of terminologies': 'Confusing CCTV technologies – “orgy” of terminologies', 'Skill Aquisition: The Indispensable Hand': 'Skill Acquisition: The Indispensable Hand', 'People Traffic Management: Access Control Taking the Centre Centre Stage': 'People Traffic Management: Access Control Taking the Centre Stage' }
/** Listing pages are filled by the CMS rather than by pasted markup. */
const LISTING: Record<string, string> = { '/blog/': 'articles', '/events/': 'events', '/products/': 'courses', '/user-services/': 'downloads', '/course-galley/shop/': 'courses' }
/** Theme demo content and retired plugin records. The old site does not serve these publicly either. */
const RETIRED = new Set(['ct_teams', 'eb_clients', 'ct_gallery', 'ct_slider', 'social_post', 'lp_question', 'lp_quiz', 'lp_lesson', 'lp_course', 'mep_events', 'wc_product_table', '3d-flip-book-category', 'event_organizer'])
const pageRoute = (post: any) => { const names = [post.slug], seen = new Set([post.id]); let parent = post.parent; while (parent && posts.has(parent) && !seen.has(parent)) { seen.add(parent); names.unshift(posts.get(parent).slug); parent = posts.get(parent).parent } return norm(names.join('/')) }

const readable = (path: string) => { try { return decodeURIComponent(path) } catch { return path } }
type Record_ = Record<string, any>
const records: Record_[] = manifest.records.filter((r: any) => r.sourceType !== 'redirect').map((r: any) => ({ ...r }))
const redirects = new Map<string, { to: string; sourceKey: string; title: string }>()
for (const r of manifest.records) if (r.sourceType === 'redirect' && r.published !== false) redirects.set(r.path, { to: r.redirectTo, sourceKey: r.sourceKey, title: r.title })
const byId = new Map<number, Record_>()
for (const r of records) {
  if (!r.sourceId) continue
  byId.set(r.sourceId, r)
  const post = posts.get(r.sourceId)
  // The SEO plugin's stored URLs were stale for pages that had been moved; WordPress serves the parent/child path.
  if (post?.type === 'page' && post.status === 'publish' && r.path !== '/' && pageRoute(post) !== r.path) {
    const old = r.path
    r.path = pageRoute(post)
    redirects.set(old, { to: r.path, sourceKey: `wp:moved:${r.sourceId}`, title: r.title })
  }
  if (r.path === '/') redirects.set('/into-the-future/', { to: '/', sourceKey: `wp:front:${r.sourceId}`, title: r.title })
  // A changed publish date changes an article's URL; WordPress kept the earlier dated links alive.
  if (post?.type === 'post' && post.slug) for (const date of new Set(meta.get(r.sourceId)?._wp_old_date || [])) {
    const old = norm(`${date.replace(/-/g, '/')}/${post.slug}`)
    if (old !== r.path) redirects.set(old, { to: r.path, sourceKey: `wp:olddate:${r.sourceId}:${date}`, title: r.title })
  }
}
const paths = new Map<string, Record_>(records.map((r) => [r.path, r]))
for (const [from, to] of Object.entries(REDIRECT)) { const existing = paths.get(from); if (existing) existing.redirectTo = to; else redirects.set(from, { to, sourceKey: `wp:screen:${from}`, title: from.replace(/[/-]+/g, ' ').trim() }) }
for (const r of records) if (['tribe_venue', 'tribe_organizer'].includes(r.sourceType)) r.redirectTo = r.sourceType === 'tribe_venue' ? '/contact' : '/about'
for (const path of [...redirects.keys()]) if (paths.has(path)) redirects.delete(path)
const settle = (path: string): string | null => {
  let current = path
  for (let i = 0; i < 6; i++) { const r = paths.get(current); const next = r ? r.redirectTo : redirects.get(current)?.to; if (!next) return r && r.published && !RETIRED.has(r.sourceType) ? current : /^\/(?:contact|schedule|about|services|corporate|policies|login|portal|library|verify|apply)(?:\/|$|\?)/.test(current) || current === '/' ? current : null; current = next }
  return null
}
const tails = new Map<string, Set<string>>()
for (const [path, r] of paths) { const tail = path.split('/').filter(Boolean).pop(); if (tail && r.published && !RETIRED.has(r.sourceType) && ['post', 'page', 'al_product', 'product', 'tribe_events', 'wpdmpro'].includes(r.sourceType)) (tails.get(tail) || tails.set(tail, new Set()).get(tail)!).add(path) }

// ---------------------------------------------------------------- media and links
const files = new Set<string>(assets.filter((a) => a.local).map((a) => a.path))
const stem = (path: string) => path.replace(/(?:-\d+x\d+|-scaled|-e\d{10,})+(?=\.\w+$)/, '').toLowerCase()
const variants = new Map<string, string[]>()
for (const path of files) (variants.get(stem(path)) || variants.set(stem(path), []).get(stem(path))!).push(path)
const area = (path: string) => { const m = path.match(/-(\d+)x(\d+)\.\w+$/); return m ? Number(m[1]) * Number(m[2]) : 1e9 }
const localPath = (raw: string): string | null => {
  let value = raw.replace(/&amp;/g, '&').trim()
  if (/^(?:https?:)?\/\//.test(value)) { const m = value.match(/^(?:https?:)?\/\/(?:www\.)?kenvisiontechniks\.com(\/.*)?$/i); if (!m) return null; value = m[1] || '/' }
  value = value.split(/[?#]/)[0]
  try { value = decodeURIComponent(value) } catch { /* keep as written */ }
  return value.startsWith('/') ? value : null
}
/** The largest surviving rendition of a picture is used instead of the old theme's crop. */
const image = (raw: string): string | null => {
  const path = localPath(raw)
  if (!path) return null
  const options = (variants.get(stem(path)) || []).slice().sort((a, b) => area(b) - area(a))
  return options[0] || (files.has(path) ? path : null)
}
const link = (raw: string): string | null => {
  let value = raw.replace(/&amp;/g, '&').replace(/%20/g, ' ').replace(/["'\\]+$/, '').trim()
  // Editors sometimes pasted a whole sentence, or a URL without its host, into the link box.
  value = value.replace(/^[\s\S]*\s(?=https?:\/\/|\/\w)/, '').replace(/^https?:\/\/(?=event\/)/, '/').replace(/^t\.ly\//, 'https://t.ly/')
  if (/^\/events?(?:\/(?:list|month|today))?\/?$/.test(value)) return '/events/'
  if (/^(?:mailto|tel):/i.test(value)) return value.replace(/\s/g, '')
  if (/^(?:javascript|data|file|about|blob):/i.test(value)) return null
  if (/^www\./i.test(value) && !/^www\.kenvisiontechniks/i.test(value)) return 'https://' + value
  const id = value.match(/[?&](?:p|page_id|wpdmdl|post)=(\d+)/)?.[1]
  if (id && /kenvisiontechniks\.com|^[/?]/.test(value)) { const r = byId.get(Number(id)); return r ? settle(r.path) : null }
  const path = localPath(/^www\.kenvisiontechniks/i.test(value) ? 'https://' + value : value)
  if (path === null) {
    if (!/^https?:\/\/[^\s/]+\.[^\s/]+/i.test(value)) return null
    if (/facebook\.com\/l\.php/.test(value)) { try { return new URL(value).searchParams.get('u') } catch { return null } }
    return value
  }
  if (path.includes('/wp-content/uploads/')) return files.has(path) ? path : image(path)
  if (/\/wp-(?:admin|login|includes|json)/.test(path)) return null
  const route = norm(path.replace(/\/{2,}/g, '/').replace(/^\/(?:kenwp|new|old_website)(?=\/)/, ''))
  const direct = settle(route)
  if (direct) return direct
  // WordPress also resolved a bare or moved slug to the page it belonged to.
  const tail = route.split('/').filter(Boolean).pop() || '', found = tails.get(tail)
  return found ? settle([...found][0]) : null
}

// ---------------------------------------------------------------- facts
const money = (cost: string, symbol: string): string => {
  const raw = squash(cost.replace(/&amp;/g, '&')), unit = squash(symbol)
  const code = (value: string) => /us|\$/i.test(value) ? 'USD' : /ke|ksh|kes/i.test(value) ? 'KES' : ''
  const numbers = raw.match(/\d[\d, ]*(?:\.\d+)?/g)?.map((x) => Number(x.replace(/[, ]/g, ''))).filter((x) => x >= 1) || []
  const units = unit.split('/').map(code).filter(Boolean), inCost = code(raw.replace(/[\d.,/\s-]/g, ''))
  return numbers.slice(0, 2).map((n, i) => `${units[i] || inCost || units[0] || 'KES'} ${n.toLocaleString('en-US')}`).join(' / ')
}
const iso = (value: string) => value && !value.startsWith('0000') ? new Date(value.replace(' ', 'T') + '+03:00').toISOString() : undefined
const html = (value: string) => value.replace(/&amp;/g, '&').replace(/&#0?39;|&#8217;/g, '’').replace(/&quot;|&#822[01];/g, '"').replace(/&nbsp;|&#160;/g, ' ').replace(/&#8211;/g, '–').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
const promo = (title: string) => { const m = title.match(/^\s*\(?((?:\(|KES|20\d\d\s*X)[^)]*?(?:discount|offer))\)?:?\s*[-–]?\s*/i); return m ? { badge: tidyTitle(m[1].replace(/^\(/, '')).replace(/!\s*/g, '! ').trim(), rest: title.slice(m[0].length) } : null }
const letters = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
const label = /^(?:title|dates?|fees?|venue|time|event (?:details|overview)|course (?:focus|overview|title)|duration|contact|mode|location|for full)\b/i
function leadFrom(record: Record_, blocks: Block[]): string {
  const title = letters(record.title)
  const pick = (value: string) => squash(html(value).replace(/<[^>]+>/g, ' ')).replace(/(\p{Ll}{2}[.!?])(?=\p{Lu})/gu, '$1 ').replace(/^[^\p{L}\p{N}"“(]+/u, '').replace(/^["“]([^"”]*)$/, '$1').replace(/^["“]([^"”]*)["”]$/, '$1')
  const candidates = [record.seo?.description || '', ...String(record.excerpt || '').split(/\n+/), ...blocks.filter((b) => b.type === 'p').slice(0, 6).map(blockText)]
  for (const strict of [true, false]) for (const raw of candidates) {
    const text = pick(raw).replace(/\.{3}$/, '…')
    // Search snippets were often cut mid-sentence; use a complete sentence when there is one.
    if (strict && !/[.!?]["”)]?$/.test(text)) continue
    if (/^\s*\d{1,2}[.)]\s/.test(squash(html(raw)))) continue
    if (/^\p{Ll}|^fig(?:ure)?\b/iu.test(text) && !/^\p{Lu}(?!ig(?:ure)?\b)/u.test(text) || text.length < 50 || text.split(' ').length < 9 || label.test(text) || letters(text) === title || /^https?:|^\+?\d{6}/.test(text) || /@\s?\d|📅|KES .*KES/.test(text)) continue
    return strict ? clip(text, 220) : clip(text, 220).replace(/[\s,;:–-]*(?<![.!?…])$/, '…')
  }
  return ''
}

// ---------------------------------------------------------------- build
const taxonomy = new Map<number, any>(source.terms.map((t: any) => [t.taxonomyId, t]))
const byTerm = new Map<string, any>(source.terms.map((t: any) => [`${t.taxonomy}:${t.id}`, t]))
const termRecord = new Map<number, Record_>()
for (const r of records) { const m = String(r.sourceKey).match(/^wp:term:(\d+)$/); if (m) termRecord.set(Number(m[1]), r) }
const related = new Map<number, Set<number>>()
for (const rel of source.relationships) (related.get(rel.postId) || related.set(rel.postId, new Set()).get(rel.postId)!).add(rel.taxonomyId)
/** A link whose words are a raw URL slug is shown with the title of the page it opens. */
const nameLinks = (blocks: Block[]) => blocks.forEach((b) => { if ('inline' in b) b.inline.forEach((x) => { if ('text' in x && x.href && x.text === x.href && x.text.startsWith('/')) x.text = paths.has(x.href) ? tidyTitle(html(paths.get(x.href)!.title)) : 'Read more'
  else if ('text' in x && x.href && !/\s/.test(x.text.trim().replace(/^yr-?\d{4} /i, '')) && (x.text.match(/-/g) || []).length >= 2 && paths.has(x.href)) x.text = tidyTitle(html(paths.get(x.href)!.title)) }) })
const today = process.env.IMPORT_DATE ? new Date(process.env.IMPORT_DATE) : new Date()
const day = (value: string) => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Nairobi' })
const dates = (from: string, to: string) => {
  const a = day(from).split(' '), b = day(to).split(' ')
  return day(from) === day(to) ? day(from) : a[2] !== b[2] ? `${a.join(' ')} – ${b.join(' ')}` : a[1] !== b[1] ? `${a[0]} ${a[1]} – ${b.join(' ')}` : `${a[0]}–${b.join(' ')}`
}
/**
 * The old schedule tables were typed by hand and disagreed with the events they linked to (titles from other months, six date formats).
 * Rows are rebuilt from the linked event, in date order, leaving out sessions that have finished.
 */
function schedules(blocks: Block[]): Block[] {
  return blocks.flatMap((b): Block[] => {
    if (b.type !== 'table') return [b]
    const head = b.rows[0].map((c) => squash(textOf(c.inline)).toLowerCase())
    if (!head.some((h) => /start date/.test(h)) || !head.some((h) => /course|ticket|code/.test(h))) return [b]
    const codeAt = head.findIndex((h) => /^course code$/.test(h))
    const rows = b.rows.slice(1).flatMap((row) => {
      const href = row.flatMap((c) => c.inline).map((x) => ('href' in x ? x.href : undefined)).find((h) => h && paths.get(h)?.sourceType === 'tribe_events')
      const event = href && paths.get(href)
      if (!event) return []
      const from = iso(one(event.sourceId, '_EventStartDate')), to = iso(one(event.sourceId, '_EventEndDate'))
      if (!from || !to || new Date(to) < today) return []
      return [{ from, to, href, event, code: codeAt >= 0 ? squash(textOf(row[codeAt].inline)).replace(/\/$/, '') : '' }]
    }).sort((a, z) => a.from.localeCompare(z.from))
    const unique = rows.filter((r, i) => rows.findIndex((x) => x.href === r.href) === i)
    const all: Block = { type: 'p', inline: [{ text: 'See all upcoming training dates', href: '/events/' }] }
    if (!unique.length) return [all]
    const cell = (text: string, href?: string) => ({ header: false, inline: text ? [{ text, href }] : [] }), header = (text: string) => ({ header: true, inline: [{ text }] })
    const coded = unique.some((r) => r.code)
    return [{ type: 'table', rows: [[...(coded ? [header('Code')] : []), header('Course'), header('Dates'), header('Fee')], ...unique.map((r) => [...(coded ? [cell(r.code)] : []), cell(eventTitle(r.event), r.href!), cell(dates(r.from, r.to)), cell(money(one(r.event.sourceId, '_EventCost'), one(r.event.sourceId, '_EventCurrencySymbol')))])] }, all]
  }).filter((b, i, every) => !(b.type === 'p' && blockText(b) === 'See all upcoming training dates' && every.slice(i + 1).some((x) => blockText(x) === 'See all upcoming training dates')))
}
const FEE_TAIL = /\s*[-–]?\s*@\s*(?:(?:KES|USD|KSH)\s*[\d.,]+K?|[\d.,]+K?\s*(?:KES|USD|KSH))(?:\s*\/\s*(?:(?:KES|USD)\s*[\d.,]+|[\d.,]+\s*(?:KES|USD)))?\s*$/i
/** Dates live in their own fields; many titles still named a month or year from an earlier run of the course. */
const DATE_TAIL = /\s*[-–:,]?\s*(?:(?:–\s*)?\(?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\b[\s\d'’,./&–-]*(?:(?:st|nd|rd|th|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b[\s\d'’,./&–-]*)*|–\s*20\d\d)(?:\s*(?:edition|\(year opener\)))?\)?\s*$/i
const eventTitle = (r: Record_) => titleCase(eventName(r).replace(DATE_TAIL, '').replace(/\s*[-–,:]\s*$/, '').replace(/\btraining$/, 'Training'))
const eventName = (r: Record_) => tidyTitle(promo(html(r.title))?.rest || html(r.title)).replace(FEE_TAIL, '').replace(/\s*\|\s*Discount.*$/i, '').replace(/\s*[-–]\s*$/, '')
/** The first export lost the markers tying captions to pictures, leaving caption text loose in the copy. */
let captions = 0
function restoreCaptions(body: string, original: string): string {
  for (const [, attributes, inner] of original.matchAll(/\[caption([^\]]*)\]([\s\S]*?)\[\/caption\]/gi)) {
    const img = inner.match(/<img\b[^>]*src="[^"]*\/([^"/]+)"[^>]*>(?:\s*<\/a>)?/i)
    if (!img) continue
    const name = img[1], tail = inner.slice(img.index! + img[0].length).trim()
    if (!tail) continue
    for (let at = body.indexOf(name); at >= 0; at = body.indexOf(name, at + 1)) {
      const start = body.lastIndexOf('<img', at), end = body.indexOf('>', at) + 1, text = body.indexOf(tail, end)
      if (start < 0 || body.slice(start, at).includes('>') || text < 0 || /[^\s]/.test(body.slice(end, text).replace(/<\/a>|&nbsp;/g, ''))) continue
      body = `${body.slice(0, start)}[caption${attributes}]${body.slice(start, text + tail.length)}[/caption]${body.slice(text + tail.length)}`
      captions++
      break
    }
  }
  return body
}
/** Tags were pasted as hashtags or straight from a chat reply; only the subject is kept. */
const topicName = (title: string) => {
  let text = title.replace(/^.*`([^`]+)`.*$/, '$1')
  text = text.replace(/^(?:here|(?:comma-)?separated|tags|keywords|main tags|the search service)\b.*?(?:[:.)]+\s*\**\s*)(?=[\p{L}\d#])/iu, '')
    .replace(/\s*(?:\*\*\s*)?(?:let me know|feel free|would you like|these (?:tags|keywords)|pro tip)\b.*$/i, '').replace(/[*`[\]{}]/g, '')
  text = text.replace(/#(\S+)/g, (_, tag) => tag.replace(/(\p{Ll}|\d)(?=\p{Lu}\p{Ll}|\p{Lu}{2,})/gu, '$1 ').replace(/(\p{Lu})(?=\p{Lu}\p{Ll})/gu, '$1 ').replace(/_/g, ' ')).replace(/#/g, '')
  return squash(text).replace(/\bWhats App\b/g, 'WhatsApp').replace(/^[\s.,:;)–-]+|[\s.,:;(–-]+$/g, '') || squash(title)
}
const fileLabel = (label: string, title: string) => {
  const name = squash(label).replace(/[-_]+/g, ' ').replace(/\.(pdf|docx?|xlsx?)$/i, '').replace(/(\p{Ll})\d$/u, '$1').trim()
  return !name || /^\d{6,}\s*wpdm/i.test(name) ? title : calmCase(name)
}
const output: Record_[] = [], report = { captions: 0, records: 0, retired: 0, redirects: 0, droppedImages: new Set<string>(), droppedLinks: new Set<string>(), empty: [] as string[] }
for (const r of records) {
  const post = posts.get(r.sourceId), term = String(r.sourceKey).startsWith('wp:term:'), template = r.sourceType === 'archive' || term ? 'topic' : TEMPLATE[r.sourceType] || 'page'
  const retired = RETIRED.has(r.sourceType) || r.path === '/products/sample-product-page/'
  const offer = promo(html(r.title))
  let title = tidyTitle(offer?.rest || html(r.title).replace(/<br\s*\/?>/gi, ', '))
  if (template === 'event') title = eventTitle(r)
  if (template === 'course') title = titleCase(title)
  title = TITLES[title] || title
  if (term) title = topicName(title)
  if (term) title = title.charAt(0).toUpperCase() + title.slice(1)
  let featured = r.featuredPath && !LISTING[r.path] ? image(r.featuredPath) : null
  const context: Context = { title, image, link, featured: featured || undefined }
  const body = term || template === 'topic' ? (term ? taxonomy.get(Number(String(r.sourceKey).split(':')[2]))?.description || '' : '') : restoreCaptions(r.bodyHtml || '', post?.content || '')
  const result = normalizeWordPress(body, context)
  let blocks = result.blocks
  // Product pages showed the short description above the main text.
  if (template === 'course' && post?.excerpt) {
    const intro = normalizeWordPress(post.excerpt, context).blocks, existing = letters(blocks.map(blockText).join(' '))
    const fresh = intro.filter((b) => !existing.includes(letters(blockText(b)).slice(0, 80)))
    if (fresh.length) { const lead = fresh.map(blockText).join(' '); if (lead.length > 220) blocks = [...fresh, ...blocks] ; else if (!r.seo?.description) r.seo = { ...r.seo, description: lead } }
  }
  nameLinks(blocks)
  blocks = schedules(blocks)
  // Without a main image, the opening picture becomes the cover so cards and shared links have one too.
  if (!featured && !LISTING[r.path] && ['article', 'course', 'event', 'page'].includes(template)) {
    const at = blocks.findIndex((b) => b.type === 'image' && !(b.image.width && b.image.width < 260)), found = blocks[at]
    if (found?.type === 'image') { featured = found.image.src; if (at < 3 && !found.image.caption) blocks.splice(at, 1) }
  }
  // Listing pages are filled automatically; what is left on them is a stray label or two.
  if (LISTING[r.path] && blocks.map(blockText).join(' ').length < 200) blocks = []
  // Venue and hours are shown beside the fee, so the same lines need not open the page as well.
  if (template === 'event') blocks = blocks.filter((b, i) => !(i < 5 && b.type === 'p' && blockText(b).length < 140 && (/^venue\s*:/i.test(blockText(b)) && one(r.sourceId, '_EventVenueID') || /^mon(?:day)?\s*[-–].{0,40}\d{1,2}[:.]\d{2}\s*am/i.test(blockText(b)))))
  if (r.sourceType === 'wpdmpro' && r.downloads?.length) blocks = blocks.filter((b) => !(b.type === 'p' && /wpdmdl=|^\/download\//.test(blockText(b))))
  result.dropped.images.forEach((x) => report.droppedImages.add(x)); result.dropped.links.forEach((x) => report.droppedLinks.add(x))
  const details: Record_ = {}
  if (r.sourceId && template === 'event') {
    details.startsAt = iso(one(r.sourceId, '_EventStartDate')); details.endsAt = iso(one(r.sourceId, '_EventEndDate'))
    const venue = posts.get(Number(one(r.sourceId, '_EventVenueID')))
    if (venue) { details.venue = tidyTitle(html(venue.title)).split(/\s+https?:/)[0].split('<')[0]; details.address = [one(venue.id, '_VenueAddress'), one(venue.id, '_VenueCity')].map((x) => squash(html(x))).map((x) => tidyTitle(x).replace(/\bq7\s*[-–]\s*q9\b/i, 'Q7–Q9').replace(/\bfeliz\b/i, 'Feliz').replace(/\bbuilding\b(?: –)?/i, 'Building,').replace(/,,/g, ',')).filter((x, i, all) => x && !all.slice(0, i).some((y) => y.toLowerCase().includes(x.toLowerCase()))).join(', ') }
    const cost = one(r.sourceId, '_EventCost'); if (cost) details.fee = money(cost, one(r.sourceId, '_EventCurrencySymbol'))
  }
  if (r.sourceType === 'product' && Number(one(r.sourceId, '_price')) >= 1) details.fee = money(one(r.sourceId, '_price'), 'KES')
  const topics = new Set<string>()
  for (const id of related.get(r.sourceId) || []) { let t = taxonomy.get(id); while (t) { const found = termRecord.get(t.taxonomyId); if (found) topics.add(found.sourceKey); t = t.parent ? byTerm.get(`${t.taxonomy}:${t.parent}`) : null } }
  if (post?.type === 'page' && post.parent && byId.get(post.parent)?.sourceType === 'page') topics.add(byId.get(post.parent)!.sourceKey)
  const seoTitle = html(r.seo?.title || '').includes('%%') ? '' : squash(html(r.seo?.title || ''))
  const published = (Boolean(r.published) && !retired) || Boolean(REDIRECT[r.path])
  const missing = result.dropped.images.length ? `Source files no longer available: ${[...new Set(result.dropped.images)].join(', ')}` : ''
  const record = {
    sourceKey: r.sourceKey, sourceId: r.sourceId, sourceType: r.sourceType, path: r.path, title, template, listing: LISTING[r.path] || undefined, published,
    badge: offer?.badge, excerpt: term || r.redirectTo ? '' : leadFrom({ ...r, title }, blocks), originalExcerpt: squash(html(r.excerpt || '')) ? html(r.excerpt) : '',
    blocks: r.redirectTo ? [] : blocks, featuredPath: featured, downloads: (r.downloads || []).map((d: any) => ({ ...d, label: fileLabel(d.label, title) })), details, topics: [...topics],
    redirectTo: r.redirectTo ? settle(r.redirectTo) || r.redirectTo : undefined, publishedAt: r.publishedAt, sourceModifiedAt: r.sourceModifiedAt, sourceUrl: r.sourceUrl,
    reviewNotes: [retired ? 'Demo or retired plugin content. It was not public on the old website, so it is kept here unpublished.' : '', r.reviewNotes, missing].filter(Boolean).join('\n'),
    seo: { title: seoTitle && letters(seoTitle) !== letters(html(r.title)) && template !== 'event' ? seoTitle : template === 'event' && details.startsAt ? `${title}, ${new Date(details.startsAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'Africa/Nairobi' })}` : '', description: squash(html(r.seo?.description || '')) },
  }
  if (!record.redirectTo && published && template !== 'topic' && !record.listing && blocks.map(blockText).join('').length < 80 && !record.downloads.length) report.empty.push(`${r.sourceType} ${r.path}`)
  output.push(record); report.records++; if (retired) report.retired++
}
for (const [path, r] of redirects) { const to = settle(path); if (!to) continue; output.push({ sourceKey: r.sourceKey, sourceType: 'redirect', template: 'page', path: readable(path), title: tidyTitle(html(r.title)) || path, published: true, redirectTo: to, blocks: [], downloads: [], details: {}, topics: [], seo: {} }); report.redirects++ }
fs.writeFileSync(outputPath, JSON.stringify(output), { mode: 0o600 })
console.log(JSON.stringify({ ...report, droppedImages: report.droppedImages.size, droppedLinks: [...report.droppedLinks].slice(0, 60), empty: report.empty }, null, 1))
void textOf
