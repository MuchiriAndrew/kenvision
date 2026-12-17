/** Creates missing image sizes for pictures uploaded before those sizes existed. Originals are not touched. */
import 'dotenv/config'
import path from 'node:path'
import fs from 'node:fs'
import sharp from 'sharp'
import { getPayload } from 'payload'
import config from './payload.config'

const payload = await getPayload({ config })
const upload: any = payload.collections.media.config.upload
const directory = path.resolve(upload.staticDir || 'media')
const wanted = upload.imageSizes.filter((x: any) => ['small', 'content'].includes(x.name))
const { docs } = await payload.find({ collection: 'media', pagination: false, depth: 0, overrideAccess: true, where: { mimeType: { like: 'image/' } } })
let written = 0, skipped = 0
const failed: string[] = []
for (const doc of docs as any[]) {
  const sizes: any = {}
  try {
    const file = path.join(directory, doc.filename)
    for (const size of wanted) {
      if (doc.sizes?.[size.name]?.filename || !doc.width || doc.mimeType === 'image/gif') continue
      // Small originals are re-encoded at their own size, which still saves a lot of weight.
      const width = Math.min(size.width, doc.width), filename = `${path.parse(doc.filename).name}-${size.name}.webp`
      const info = await sharp(file).rotate().resize({ width, withoutEnlargement: true }).webp(size.formatOptions.options).toFile(path.join(directory, filename))
      sizes[size.name] = { filename, width: info.width, height: info.height, mimeType: 'image/webp', filesize: info.size, url: `/api/media/file/${encodeURIComponent(filename)}` }
    }
    if (!Object.keys(sizes).length) { skipped++; continue }
    await payload.db.updateOne({ collection: 'media', id: doc.id, data: { sizes: { ...doc.sizes, ...sizes } }, req: { payload } as any })
    written++
  } catch (error) { failed.push(`${doc.filename}: ${error}`); for (const x of Object.values<any>(sizes)) fs.rmSync(path.join(directory, x.filename), { force: true }) }
  if ((written + skipped) % 200 === 0) console.log({ written, skipped })
}
console.log(JSON.stringify({ written, skipped, failed }, null, 1))
await payload.destroy()
process.exit(0)
