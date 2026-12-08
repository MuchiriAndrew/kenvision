import type { CollectionConfig } from 'payload'
import { hasRole, ownRecordOrRole } from '../access/roles'

export const Enrollments: CollectionConfig = {
  slug: 'enrollments',
  admin: {
    group: 'Students',
    useAsTitle: 'student',
    defaultColumns: ['student', 'intake', 'status', 'updatedAt'],
  },
  access: {
    read: ownRecordOrRole('student', 'admin', 'registrar', 'registrar'),
    create: hasRole('admin', 'registrar'),
    update: hasRole('admin', 'registrar', 'registrar'),
    delete: hasRole('admin'),
  },
  fields: [
    {
      name: 'source',
      type: 'select',
      defaultValue: 'staff',
      options: ['application', 'staff', 'portal-booking'],
    },
    { name: 'application', type: 'relationship', relationTo: 'applications' },
    { name: 'student', type: 'relationship', relationTo: 'students', required: true, index: true },
    { name: 'intake', type: 'relationship', relationTo: 'intakes', required: true, index: true },
    {
      name: 'status',
      admin: { components: { Cell: '/components/admin/StatusCell#StatusCell' } },
      type: 'select',
      defaultValue: 'confirmed',
      options: ['pending-payment', 'confirmed', 'in-progress', 'completed', 'cancelled'],
    },
    { name: 'trainer', type: 'text' },
    { name: 'joiningInstructions', type: 'textarea' },
    { name: 'whatToBring', type: 'textarea' },
    { name: 'attendance', type: 'number', min: 0, max: 100 },
  ],
}
