import type { CollectionConfig } from 'payload'
import { hasSection } from '../access/roles'
import { card, needed, row } from '../lib/fields'

export const Clients: CollectionConfig = {
  slug: 'clients',
  labels: { singular: 'Client', plural: 'Clients' },
  admin: { group: 'Website', useAsTitle: 'name' },
  access: {
    read: () => true,
    create: hasSection('website'),
    update: hasSection('website'),
    delete: hasSection('website'),
  },
  fields: [
    card('Client', [
      row(
        {
          name: 'name',
          type: 'text',
          label: 'Name',
          required: true,
          ...needed('Add the client’s name'),
        },
        { name: 'url', type: 'text', label: 'Website' },
      ),
      { name: 'logo', type: 'upload', relationTo: 'media', label: 'Logo' },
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
