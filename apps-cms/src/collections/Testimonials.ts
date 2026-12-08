import type { CollectionConfig } from 'payload'
import { hasRole } from '../access/roles'
export const Testimonials: CollectionConfig = {
  slug: 'testimonials',
  admin: { group: 'Website', useAsTitle: 'person' },
  access: {
    read: () => true,
    create: hasRole('admin', 'editor'),
    update: hasRole('admin', 'editor'),
    delete: hasRole('admin'),
  },
  fields: [
    { name: 'quote', type: 'textarea', required: true },
    { name: 'person', type: 'text', required: true },
    { name: 'organization', type: 'text' },
    { name: 'photo', type: 'upload', relationTo: 'media' },
    { name: 'sortOrder', type: 'number', defaultValue: 0 },
    { name: 'published', type: 'checkbox', defaultValue: false },
  ],
}
