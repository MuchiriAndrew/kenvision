import type { CollectionConfig } from 'payload'
import { hasRole } from '../access/roles'
export const Clients: CollectionConfig = {
  slug: 'clients',
  admin: { group: 'Website', useAsTitle: 'name' },
  access: {
    read: () => true,
    create: hasRole('admin', 'editor'),
    update: hasRole('admin', 'editor'),
    delete: hasRole('admin'),
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'logo', type: 'upload', relationTo: 'media' },
    { name: 'url', type: 'text' },
    { name: 'sortOrder', type: 'number', defaultValue: 0 },
    { name: 'published', type: 'checkbox', defaultValue: false },
  ],
}
