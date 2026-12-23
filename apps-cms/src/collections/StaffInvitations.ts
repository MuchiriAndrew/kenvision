import type { CollectionConfig } from 'payload'
import { nobody, SECTIONS, superOnly } from '../access/roles'

/** STAFF-5. Made, sent again and cancelled by the endpoints in lib/staff.ts. */
export const StaffInvitations: CollectionConfig = {
  slug: 'staff-invitations',
  admin: { hidden: true, useAsTitle: 'email' },
  access: { read: superOnly, create: nobody, update: nobody, delete: nobody },
  fields: [
    { name: 'fullName', type: 'text', required: true },
    { name: 'email', type: 'email', required: true, index: true },
    {
      name: 'role',
      type: 'select',
      required: true,
      options: ['super-admin', 'registrar', 'finance', 'editor', 'custom'],
    },
    { name: 'sections', type: 'select', hasMany: true, options: [...SECTIONS] },
    // Only a fingerprint of the link is kept, so nobody can open it from the database.
    { name: 'tokenHash', type: 'text', index: true, access: { read: nobody } },
    { name: 'expiresAt', type: 'date', required: true },
    { name: 'invitedBy', type: 'relationship', relationTo: 'users' },
    { name: 'acceptedAt', type: 'date' },
    { name: 'cancelledAt', type: 'date' },
  ],
}
