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
      { name: 'thumb', width: 400, height: 250, formatOptions: { format: 'webp', options: { quality: 75 } } },
      { name: 'card', width: 800, height: 500, formatOptions: { format: 'webp', options: { quality: 75 } } },
      { name: 'hero', width: 1600, height: 900, formatOptions: { format: 'webp', options: { quality: 75 } } },
      { name: 'og', width: 1200, height: 630, formatOptions: { format: 'webp', options: { quality: 80 } } },
    ],
  },
}
