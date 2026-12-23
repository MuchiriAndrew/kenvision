import type { CollectionConfig } from 'payload'
import { hasSection, superOnly } from '../access/roles'
import { card, needed } from '../lib/fields'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Photo', plural: 'Media' },
  admin: { group: 'Website', useAsTitle: 'alt', listSearchableFields: ['alt', 'filename'] },
  access: {
    read: () => true,
    // A course or class needs its own photo, so the people who write those can add one.
    create: hasSection('website', 'courses'),
    update: hasSection('website'),
    delete: superOnly,
  },
  hooks: {
    afterChange: [
      // Pages store their finished HTML, so replacing a picture has to refresh the pages that show it.
      async ({ doc, previousDoc, operation, req }) => {
        if (
          operation !== 'update' ||
          req.context?.skipRevalidation ||
          !previousDoc?.filename ||
          previousDoc.filename === doc.filename
        )
          return doc
        const pages = await req.payload.find({
          collection: 'legacy-content',
          where: { bodyHtml: { contains: `/file/${previousDoc.filename.replace(/\.\w+$/, '')}` } },
          limit: 100,
          depth: 0,
          overrideAccess: true,
          req,
        })
        for (const page of pages.docs)
          await req.payload.update({
            collection: 'legacy-content',
            id: page.id,
            data: { contentMode: page.contentMode },
            depth: 0,
            overrideAccess: true,
            req,
          })
        return doc
      },
    ],
  },
  fields: [
    card('Photo', [
      {
        name: 'alt',
        type: 'text',
        label: 'Describe the photo',
        required: true,
        admin: { description: 'Read out to people who can’t see it, and used to find it here.' },
        ...needed('Describe the photo'),
      },
      {
        name: 'credit',
        type: 'text',
        label: 'Credit',
        admin: { description: 'Optional. Who took it.' },
      },
    ]),
    { name: 'sourceUrl', type: 'text', admin: { hidden: true } },
  ],
  upload: {
    focalPoint: true,
    imageSizes: [
      // Uncropped renditions for photos inside articles.
      {
        name: 'small',
        width: 640,
        withoutEnlargement: true,
        formatOptions: { format: 'webp', options: { quality: 76 } },
      },
      {
        name: 'content',
        width: 1280,
        withoutEnlargement: true,
        formatOptions: { format: 'webp', options: { quality: 78 } },
      },
      {
        name: 'thumb',
        width: 400,
        height: 250,
        formatOptions: { format: 'webp', options: { quality: 75 } },
      },
      {
        name: 'card',
        width: 800,
        height: 500,
        formatOptions: { format: 'webp', options: { quality: 75 } },
      },
      {
        name: 'hero',
        width: 1600,
        height: 900,
        formatOptions: { format: 'webp', options: { quality: 75 } },
      },
      {
        name: 'og',
        width: 1200,
        height: 630,
        formatOptions: { format: 'webp', options: { quality: 80 } },
      },
    ],
  },
}
