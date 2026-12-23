import type { CollectionConfig } from 'payload'
import { hasSection } from '../access/roles'
import { card, needed, row } from '../lib/fields'

export const Testimonials: CollectionConfig = {
  slug: 'testimonials',
  labels: { singular: 'Testimonial', plural: 'Testimonials' },
  admin: { group: 'Website', useAsTitle: 'person' },
  access: {
    read: () => true,
    create: hasSection('website'),
    update: hasSection('website'),
    delete: hasSection('website'),
  },
  fields: [
    card('Testimonial', [
      {
        name: 'quote',
        type: 'textarea',
        label: 'What they said',
        required: true,
        admin: { rows: 4 },
        ...needed('Write what they said'),
      },
      row(
        { name: 'person', type: 'text', label: 'Name', required: true, ...needed('Add their name') },
        { name: 'organization', type: 'text', label: 'Organisation' },
      ),
      { name: 'photo', type: 'upload', relationTo: 'media', label: 'Photo' },
      {
        name: 'published',
        type: 'checkbox',
        label: 'Show on the website',
        defaultValue: false,
      },
    ]),
    { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { hidden: true } },
  ],
}
