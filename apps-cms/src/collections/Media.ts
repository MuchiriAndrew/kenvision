import type { CollectionConfig } from 'payload'
import { hasRole } from '../access/roles'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
    create: hasRole('admin', 'editor'),
    update: hasRole('admin', 'editor'),
    delete: hasRole('admin'),
  },
  hooks: {
    afterChange: [
      // Pages store their finished HTML, so replacing a picture has to refresh the pages that show it.
      async ({ doc, previousDoc, operation, req }) => {
        if (operation !== 'update' || req.context?.skipRevalidation || !previousDoc?.filename || previousDoc.filename === doc.filename) return doc
        const pages = await req.payload.find({ collection: 'legacy-content', where: { bodyHtml: { contains: previousDoc.filename.replace(/\.\w+$/, '') } }, limit: 100, depth: 0, overrideAccess: true, req })
        for (const page of pages.docs) await req.payload.update({ collection: 'legacy-content', id: page.id, data: { contentMode: page.contentMode }, depth: 0, overrideAccess: true, req })
        return doc
      },
    ],
  },
  fields: [
    { name: 'credit', type: 'text' },
    { name: 'sourceUrl', type: 'text' },
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
  ],
  upload: {
    focalPoint: true,
    imageSizes: [
      // Uncropped renditions for photos inside articles.
      { name: 'small', width: 640, withoutEnlargement: true, formatOptions: { format: 'webp', options: { quality: 76 } } },
      { name: 'content', width: 1280, withoutEnlargement: true, formatOptions: { format: 'webp', options: { quality: 78 } } },
      { name: 'thumb', width: 400, height: 250, formatOptions: { format: 'webp', options: { quality: 75 } } },
      { name: 'card', width: 800, height: 500, formatOptions: { format: 'webp', options: { quality: 75 } } },
      { name: 'hero', width: 1600, height: 900, formatOptions: { format: 'webp', options: { quality: 75 } } },
      { name: 'og', width: 1200, height: 630, formatOptions: { format: 'webp', options: { quality: 80 } } },
    ],
  },
}
