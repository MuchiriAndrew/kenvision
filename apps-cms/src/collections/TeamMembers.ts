import type { CollectionConfig } from 'payload'
import { hasRole } from '../access/roles'
export const TeamMembers: CollectionConfig = {
  slug: 'team-members',
  admin: { group: 'Website', useAsTitle: 'name' },
  access: {
    read: () => true,
    create: hasRole('admin', 'editor'),
    update: hasRole('admin', 'editor'),
    delete: hasRole('admin'),
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'role', type: 'text' },
    { name: 'bio', type: 'textarea' },
    { name: 'photo', type: 'upload', relationTo: 'media' },
    { name: 'sortOrder', type: 'number', defaultValue: 0 },
    { name: 'published', type: 'checkbox', defaultValue: false },
  ],
}
