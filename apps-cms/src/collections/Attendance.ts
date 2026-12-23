import type { CollectionConfig } from 'payload'
import { hasSection, nobody } from '../access/roles'

/** CLS-2: one mark for each person each day. No row means the day has not been marked. */
export const Attendance: CollectionConfig = {
  slug: 'attendance',
  admin: { hidden: true },
  access: { read: hasSection('courses', 'students'), create: nobody, update: nobody, delete: nobody },
  indexes: [{ fields: ['intake', 'student', 'day'], unique: true }],
  fields: [
    { name: 'intake', type: 'relationship', relationTo: 'intakes', required: true, index: true },
    { name: 'student', type: 'relationship', relationTo: 'students', required: true, index: true },
    { name: 'day', type: 'text', required: true },
    { name: 'mark', type: 'select', required: true, options: ['here', 'away'] },
  ],
}
