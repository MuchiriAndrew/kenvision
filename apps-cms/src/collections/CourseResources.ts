import { type CollectionConfig } from 'payload'
import { enrolledCourseAccess, hasSection } from '../access/roles'
import { also, card, choice, link, needed, row } from '../lib/fields'
import { options } from '../lib/text'

export const CourseResources: CollectionConfig = {
  slug: 'course-resources',
  labels: { singular: 'Resource', plural: 'Resources' },
  admin: { group: 'Training', useAsTitle: 'title' },
  access: {
    read: enrolledCourseAccess,
    create: hasSection('resources'),
    update: hasSection('resources'),
    delete: hasSection('resources'),
  },
  fields: [
    card('Resource', [
      row(
        { name: 'title', type: 'text', label: 'Title', required: true, ...needed('Add a title') },
        {
          name: 'course',
          type: 'relationship',
          relationTo: 'courses',
          label: 'Course',
          required: true,
          index: true,
          filterOptions: { archivedAt: { exists: false } },
          admin: { allowCreate: false, allowEdit: false },
          ...needed('Choose a course'),
        },
      ),
      { name: 'description', type: 'textarea', label: 'Description', admin: { rows: 4 } },
      {
        name: 'resourceType',
        type: 'select',
        label: 'Type',
        defaultValue: 'document',
        options: options('resourceType'),
        admin: { components: { Field: choice } },
      },
      { name: 'file', type: 'upload', relationTo: 'files', label: 'File' },
      {
        name: 'externalUrl',
        type: 'text',
        label: 'Or a link',
        ...also(
          (value, { data }) =>
            !data.published || Boolean(data.file || value) || 'Choose a file or paste a link first',
          link,
        ),
      },
      {
        name: 'published',
        type: 'checkbox',
        label: 'Show in the student portal',
        defaultValue: false,
      },
    ]),
    { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { hidden: true } },
  ],
}
