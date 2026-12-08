import type { CollectionConfig } from 'payload'
import { hasRole } from '../access/roles'

export const Courses: CollectionConfig = {
  slug: 'courses',
  admin: {
    group: 'Training',
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'active', 'updatedAt'],
  },
  access: {
    read: () => true,
    create: hasRole('admin', 'editor', 'registrar'),
    update: hasRole('admin', 'editor', 'registrar'),
    delete: hasRole('admin'),
  },
  fields: [
    {
      name: 'outcomes',
      type: 'array',
      fields: [{ name: 'outcome', type: 'text', required: true }],
    },
    { name: 'featuredOnHome', type: 'checkbox', defaultValue: false },
    { name: 'title', type: 'text', required: true, index: true },
    { name: 'slug', type: 'text', required: true, unique: true },
    {
      name: 'category',
      type: 'select',
      required: true,
      index: true,
      options: [
        'Security Systems',
        'Automotive',
        'Electrical & Power',
        'ICT & Technical',
        'Professional & Management',
      ],
    },
    { name: 'summary', type: 'textarea', required: true },
    { name: 'description', type: 'richText' },
    { name: 'fee', type: 'number', min: 0 },
    { name: 'duration', type: 'text' },
    {
      name: 'deliveryModes',
      type: 'select',
      hasMany: true,
      options: ['In person', 'Online', 'Hybrid'],
    },
    { name: 'tags', type: 'text', hasMany: true },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      validate: (value: any, { operation }: any) =>
        operation === 'create' && !value ? 'Choose a course image before creating a course.' : true,
    },
    { name: 'active', type: 'checkbox', defaultValue: true, index: true },
    { name: 'sortOrder', type: 'number', defaultValue: 0 },
    {
      name: 'seo',
      type: 'group',
      fields: [
        { name: 'title', type: 'text' },
        { name: 'description', type: 'textarea' },
      ],
    },
  ],
}
