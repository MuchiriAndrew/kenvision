import type { CollectionConfig } from 'payload'
import { hasRole, ownRecordOrRole } from '../access/roles'

const staffOnly = hasRole('admin', 'finance', 'registrar')

export const Payments: CollectionConfig = {
  slug: 'payments',
  admin: {
    listSearchableFields: ['reference', 'mpesaCode'],
    group: 'Admissions',
    useAsTitle: 'reference',
    defaultColumns: ['reference', 'student', 'amount', 'status', 'paidAt'],
  },
  access: {
    read: ownRecordOrRole('student', 'admin', 'finance', 'registrar'),
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
  },
  fields: [
    { name: 'application', type: 'relationship', relationTo: 'applications', unique: true },
    { name: 'mpesaCode', type: 'text', unique: true },
    { name: 'confirmedBy', type: 'relationship', relationTo: 'users' },
    { name: 'reference', type: 'text', required: true, unique: true },
    { name: 'student', type: 'relationship', relationTo: 'students', required: true, index: true },
    { name: 'intake', type: 'relationship', relationTo: 'intakes' },
    { name: 'amount', type: 'number', required: true, min: 0 },
    { name: 'currency', type: 'text', defaultValue: 'KES' },
    {
      name: 'method',
      type: 'select',
      options: ['M-Pesa', 'Bank transfer', 'Cash', 'Card', 'PayPal'],
    },
    {
      name: 'status',
      admin: { components: { Cell: '/components/admin/StatusCell#StatusCell' } },
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: ['pending', 'confirmed', 'rejected', 'refunded', 'paid', 'failed'],
    },
    { name: 'paidAt', type: 'date' },
    { name: 'receipt', type: 'upload', relationTo: 'media' },
    { name: 'notes', type: 'textarea' },
  ],
}
