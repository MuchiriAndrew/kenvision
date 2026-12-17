/** Link newly recovered WordPress media to unchanged staging import records only. */
import 'dotenv/config'
import fs from 'node:fs'
import { getPayload } from 'payload'
import config from './payload.config'

const manifestPath = process.argv[2]
if (!manifestPath) throw new Error('Usage: tsx src/repair-wordpress-assets.ts manifest.json')
if (process.env.STAGING !== 'true' || !new URL(process.env.DATABASE_URL || '').pathname.endsWith('/kenvision_staging')) {
  throw new Error('WordPress asset repair is restricted to the isolated kenvision_staging database')
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
const payload = await getPayload({ config })
const stats = { recordsChecked: 0, recordsUpdated: 0, featuredImagesLinked: 0, downloadFilesLinked: 0, skippedEdited: 0, errors: [] as string[] }
const relationId = (value: any) => {
  const raw = value && typeof value === 'object' ? value.id : value
  const id = typeof raw === 'number' ? raw : Number(raw)
  return Number.isInteger(id) && id > 0 ? id : undefined
}

try {
  for (const record of manifest.records) {
    const needsDownloads = record.sourceType === 'wpdmpro' && (record.downloads || []).length > 0
    if (!needsDownloads && !record.featuredPath) continue
    stats.recordsChecked++
    try {
      const existing = await payload.find({ collection: 'legacy-content', where: { sourceKey: { equals: record.sourceKey } }, limit: 1, depth: 0, overrideAccess: true })
      const doc: any = existing.docs[0]
      if (!doc || doc.importHash !== record.importHash) { stats.skippedEdited++; continue }
      const patch: Record<string, any> = {}
      let imageLinked = false
      if (record.featuredPath && !doc.featuredImage) {
        const asset = await payload.find({ collection: 'legacy-assets', where: { path: { equals: record.featuredPath } }, limit: 1, depth: 0, overrideAccess: true })
        const fileId = relationId(asset.docs[0]?.file)
        if (fileId) { patch.featuredImage = fileId; imageLinked = true }
      }
      let linkedDownloads: any[] = []
      if (needsDownloads && Array.isArray(doc.downloads) && doc.downloads.length === 0 && String(doc.reviewNotes || '').includes('Missing source downloads:')) {
        for (const download of record.downloads) {
          const asset = await payload.find({ collection: 'legacy-assets', where: { path: { equals: download.path } }, limit: 1, depth: 0, overrideAccess: true })
          const fileId = relationId(asset.docs[0]?.file)
          if (fileId) linkedDownloads.push({ label: download.label, file: fileId })
        }
        if (linkedDownloads.length) {
          patch.downloads = linkedDownloads
          patch.reviewNotes = String(doc.reviewNotes).split('\n').filter((note: string) => !note.startsWith('Missing source downloads:')).join('\n')
        }
      }
      if (Object.keys(patch).length) {
        await payload.update({ collection: 'legacy-content', id: doc.id, data: patch, overrideAccess: true, context: { skipRevalidation: true } })
        stats.recordsUpdated++
        if (imageLinked) stats.featuredImagesLinked++
        stats.downloadFilesLinked += linkedDownloads.length
      }
    } catch (error) {
      stats.errors.push(`${record.path}: ${String(error)}`)
    }
  }
  console.log(JSON.stringify(stats))
} finally {
  await payload.destroy()
}
if (stats.errors.length) process.exit(1)
