/**
 * Loads the output of build-wordpress.ts into the CMS.
 *   tsx src/apply-wordpress.ts records.json report.json [--apply]
 * Safe to run again: unchanged records are skipped, and anything an editor has changed since the
 * previous run is left alone and listed in the report.
 */
import 'dotenv/config'
import crypto from 'node:crypto'
import fs from 'node:fs'
import { getPayload } from 'payload'
import config from './payload.config'
import { toLexical } from './lib/wordpress/lexical'

const [recordsPath, reportPath] = process.argv.slice(2)
if (!recordsPath || !reportPath) throw Error('Usage: tsx src/apply-wordpress.ts records.json report.json [--apply]')
const database = new URL(process.env.DATABASE_URL || '')
const local = ['localhost', '127.0.0.1'].includes(database.hostname) && database.pathname === '/kenvision_wp_local'
if (!local && !(process.env.STAGING === 'true' && database.pathname === '/kenvision_staging')) throw Error('This import only runs against the kenvision_staging database with STAGING=true')

const apply = process.argv.includes('--apply')
const records: any[] = JSON.parse(fs.readFileSync(recordsPath, 'utf8'))
const payload = await getPayload({ config })
/** Raise this after changing lexicalToHtml or media renditions, so stored pages are rendered again. */
const RENDERER = 3
const context = { skipRevalidation: true }
const all = (collection: any, select?: any) => payload.find({ collection, pagination: false, depth: 0, overrideAccess: true, select }).then((x) => x.docs as any[])
// Postgres may return object keys in another order, so keys are sorted before hashing.
const stable = (value: any): string => Array.isArray(value) ? `[${value.map(stable).join()}]` : value && typeof value === 'object' ? `{${Object.keys(value).filter((k) => value[k] != null).sort().map((k) => `${k}:${stable(value[k])}`).join()}}` : JSON.stringify(value ?? null)
const hash = (value: unknown) => crypto.createHash('sha256').update(stable(value)).digest('hex').slice(0, 20)
const fingerprint = (doc: any) => hash([doc.title, doc.path, doc.excerpt || '', doc.body, doc.published, doc.featuredImage, doc.redirectTo || ''])

const files = new Map<string, number>((await all('legacy-assets')).map((x) => [x.path, Number(x.file)]))
const existing = new Map<string, any>((await all('legacy-content')).map((x) => [x.sourceKey, x]))
const intakes = (await all('intakes')).filter((x) => x.published && x.code)
const report = { created: 0, updated: 0, unchanged: 0, removed: [] as string[], keptEditorChanges: [] as string[], missingMedia: [] as string[], intakes: [] as any[], errors: [] as any[] }

const day = (value: string) => new Date(value).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
const words = (value: string) => new Set(value.toLowerCase().split(/[^a-z0-9]+/).filter((x) => x.length > 2 && !['and', 'the', 'skills', 'training', 'installation', 'systems', 'system', 'maintenance', 'repair', 'practical', 'management', 'basic'].includes(x)))
/** A session may only be booked online when date, subject and price all agree with the intake. */
function matchIntake(record: any): number | undefined {
  if (record.template !== 'event' || !record.details.startsAt) return
  const subject = words(record.title)
  const sameCourse = intakes.filter((x) => day(x.startsAt) === day(record.details.startsAt) && [...words(x.name)].filter((w) => subject.has(w)).length >= 2)
  for (const x of sameCourse) {
    const fee = `${x.currency} ${Number(x.fee).toLocaleString('en-US')}`, agrees = record.details.fee === fee
    report.intakes.push({ path: record.path, event: record.details.fee, intake: `${x.code} ${fee}`, linked: agrees })
    if (agrees) return Number(x.id)
  }
}

const keys = new Set(records.map((x) => x.sourceKey))
const stale = [...existing.values()].filter((x) => x.sourceKey.startsWith('wp:') && !keys.has(x.sourceKey))
report.removed = stale.map((x) => x.path)
const work: any[] = []
for (const record of records) {
  const { blocks, featuredPath, downloads, topics, ...rest } = record
  const mediaId = (src: string) => { const id = files.get(src); if (!id) report.missingMedia.push(`${record.path} ${src}`); return id }
  const mapped = (downloads || []).map((x: any) => ({ label: x.label, file: files.get(x.path) })).filter((x: any) => x.file)
  const absent = (downloads || []).filter((x: any) => !files.has(x.path)).map((x: any) => x.path)
  const inputHash = hash([RENDERER, record])
  const before = existing.get(record.sourceKey)
  const [oldInput, oldFingerprint] = String(before?.importHash || '').split(':')
  if (before && oldFingerprint && fingerprint(before) !== oldFingerprint) { report.keptEditorChanges.push(record.path); continue }
  const intake = matchIntake(record)
  if (before && oldInput === inputHash && (before.details?.intake || undefined) === intake) { report.unchanged++; continue }
  work.push({
    before, inputHash, topics,
    data: {
      badge: null, listing: null, redirectTo: null, excerpt: null, ...rest, contentMode: 'richText',
      body: blocks?.length ? toLexical(blocks, mediaId) : null,
      bodyHtml: '',
      featuredImage: featuredPath ? mediaId(featuredPath) ?? null : null,
      downloads: mapped,
      details: { startsAt: null, endsAt: null, fee: null, venue: null, address: null, ...rest.details, intake: intake ?? null },
      reviewNotes: [String(rest.reviewNotes || '').replace(/data:[^\s,]+,[^\s,]{60,}/g, '(embedded image)'), absent.length ? `Missing source downloads: ${absent.join(', ')}` : ''].filter(Boolean).join('\n'),
    },
  })
}
console.log(JSON.stringify({ apply, toWrite: work.length, unchanged: report.unchanged, remove: stale.length, kept: report.keptEditorChanges.length, missingMedia: report.missingMedia.length }))
if (apply) {
  for (const doc of stale) await payload.delete({ collection: 'legacy-content', id: doc.id, overrideAccess: true, context })
  // Addresses are unique, so records that swap addresses step aside first.
  for (const { before, data } of work) if (before && before.path !== data.path) await payload.db.updateOne({ collection: 'legacy-content', id: before.id, data: { path: `/moving/${before.id}/` }, req: { payload } as any })
  let done = 0
  for (const item of work) {
    try {
      const { before, data } = item
      const saved: any = before
        ? await payload.update({ collection: 'legacy-content', id: before.id, data, depth: 0, overrideAccess: true, context })
        : await payload.create({ collection: 'legacy-content', data, depth: 0, overrideAccess: true, context })
      existing.set(data.sourceKey, saved)
      item.saved = saved
      before ? report.updated++ : report.created++
    } catch (error: any) { report.errors.push({ path: item.data.path, error: String(error), data: error?.data?.errors }) }
    if (++done % 500 === 0) console.log(JSON.stringify({ done, errors: report.errors.length }))
  }
  // Second pass: every record exists now, so topics can point at each other.
  for (const item of work) {
    if (!item.saved) continue
    const topics = (item.topics || []).map((key: string) => existing.get(key)?.id).filter(Boolean)
    try {
      const current = await payload.findByID({ collection: 'legacy-content', id: item.saved.id, depth: 0, overrideAccess: true })
const importHash = `${item.inputHash}:${fingerprint(current)}`
      // The direct database update is quicker but cannot write relationships.
      if (topics.length || current.topics?.length) await payload.update({ collection: 'legacy-content', id: item.saved.id, data: { topics, importHash }, depth: 0, overrideAccess: true, context })
      else await payload.db.updateOne({ collection: 'legacy-content', id: item.saved.id, data: { importHash }, req: { payload } as any })
    } catch (error) { report.errors.push({ path: item.data.path, stage: 'topics', error: String(error) }) }
  }
}
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), { mode: 0o600 })
console.log(JSON.stringify({ ...report, removed: report.removed.length, missingMedia: report.missingMedia.length, keptEditorChanges: report.keptEditorChanges.length, intakes: undefined, errors: report.errors.slice(0, 10), errorCount: report.errors.length }, null, 1))
await payload.destroy()
process.exit(report.errors.length ? 1 : 0)
