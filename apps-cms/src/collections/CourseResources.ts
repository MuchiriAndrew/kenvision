import type { CollectionConfig } from 'payload'
import { enrolledCourseAccess, hasRole } from '../access/roles'

export const CourseResources: CollectionConfig = {
  slug: 'course-resources',
  admin: {
    group: 'Training',
    useAsTitle: 'title',
    defaultColumns: ['title', 'course', 'published', 'updatedAt'],
  },
  access: {
    read: enrolledCourseAccess,
    create: hasRole('admin', 'editor', 'registrar', 'registrar'),
    update: hasRole('admin', 'editor', 'registrar', 'registrar'),
    delete: hasRole('admin'),
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'description', type: 'textarea' },
    { name: 'course', type: 'relationship', relationTo: 'courses', required: true, index: true },
    { name: 'file', type: 'upload', relationTo: 'files' },
    { name: 'externalUrl', type: 'text' },
    {
      name: 'resourceType',
      type: 'select',
      defaultValue: 'document',
      options: ['document', 'video', 'link', 'image'],
    },
    { name: 'published', type: 'checkbox', defaultValue: false },
    { name: 'sortOrder', type: 'number', defaultValue: 0 },
  ],
}
