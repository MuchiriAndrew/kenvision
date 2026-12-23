import type { CollectionConfig } from 'payload'
import { isStaff, nobody, sectionsOf } from '../access/roles'

/** Something that happened. Reading one never finishes the task it is about. */
export const Notifications: CollectionConfig = {
  slug: 'notifications',
  admin: { hidden: true, useAsTitle: 'text' },
  access: {
    // STAFF-3: people hear only about the sections they can open.
    read: ({ req }) => isStaff(req.user) && { section: { in: sectionsOf(req.user) } },
    create: nobody,
    update: nobody,
    delete: nobody,
  },
  fields: [
    { name: 'text', type: 'text', required: true },
    { name: 'detail', type: 'text' },
    {
      name: 'kind',
      type: 'select',
      required: true,
      options: ['payment', 'application', 'enquiry', 'intake-full', 'announcement'],
    },
    { name: 'section', type: 'text', required: true, index: true },
    { name: 'recordCollection', type: 'text' },
    { name: 'recordId', type: 'text' },
    { name: 'readBy', type: 'relationship', relationTo: 'users', hasMany: true, access: { read: nobody } },
  ],
}
