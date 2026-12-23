import type { CollectionConfig } from 'payload'
import { hasSection } from '../access/roles'
import { card, needed, row } from '../lib/fields'

export const TeamMembers: CollectionConfig = {
  slug: 'team-members',
  labels: { singular: 'Person', plural: 'Team' },
  admin: { group: 'Website', useAsTitle: 'name' },
  access: {
    read: () => true,
    create: hasSection('website'),
    update: hasSection('website'),
    delete: hasSection('website'),
  },
  fields: [
    card('Person', [
      row(
        { name: 'name', type: 'text', label: 'Name', required: true, ...needed('Add their name') },
        { name: 'role', type: 'text', label: 'Role' },
      ),
      { name: 'bio', type: 'textarea', label: 'About them', admin: { rows: 4 } },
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
