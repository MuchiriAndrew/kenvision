import type { CollectionConfig } from 'payload'
import { hasSection, nobody } from '../access/roles'
import { amount, amountField, card, choice, lines, needed, row, saveLines } from '../lib/fields'
import { freeSlug } from '../lib/intakes'

export const Courses: CollectionConfig = {
  slug: 'courses',
  labels: { singular: 'Course', plural: 'Courses' },
  admin: { group: 'Training', useAsTitle: 'title' },
  access: {
    read: () => true,
    create: hasSection('courses'),
    update: hasSection('courses'),
    delete: nobody,
  },
  hooks: {
    beforeValidate: [
      async ({ data, operation, req }) => {
        // The web address comes from the first name and then stays, so shared links go on working.
        if (operation === 'create' && data?.title && !data.slug)
          data.slug = await freeSlug(req, 'courses', data.title)
        // Shown as one choice. Stored as a list, as it always was.
        if (typeof data?.deliveryModes === 'string') data.deliveryModes = [data.deliveryModes]
        return data
      },
    ],
    beforeChange: [saveLines('outcomes', 'outcome')],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'About the course',
          fields: [
            card('Course', [
              {
                name: 'title',
                type: 'text',
                label: 'Course name',
                required: true,
                index: true,
                ...needed('Add the course name'),
              },
              {
                name: 'category',
                type: 'select',
                label: 'Category',
                required: true,
                index: true,
                options: [
                  'Security Systems',
                  'Automotive',
                  'Electrical & Power',
                  'ICT & Technical',
                  'Professional & Management',
                ],
                admin: { components: { Field: choice } },
                ...needed('Choose a category'),
              },
              {
                name: 'summary',
                type: 'textarea',
                label: 'Short summary',
                required: true,
                admin: {
                  description: 'One or two sentences. Shown on course cards.',
                  rows: 3,
                },
                ...needed('Write a short summary'),
              },
              { name: 'description', type: 'richText', label: 'Full description' },
              {
                name: 'image',
                type: 'upload',
                relationTo: 'media',
                label: 'Photo',
                validate: (value: any, { operation }: any) =>
                  operation === 'create' && !value ? 'Choose a photo' : true,
              },
            ]),
          ],
        },
        {
          label: 'Fee and format',
          fields: [
            card('Fee and format', [
              row(
                {
                  name: 'fee',
                  type: 'number',
                  label: 'Usual fee in KES',
                  min: 0,
                  admin: {
                    components: { Field: amountField },
                    description: 'Each intake can set its own fee, in KES or USD.',
                  },
                  ...amount(),
                },
                { name: 'duration', type: 'text', label: 'Length' },
              ),
              {
                name: 'deliveryModes',
                type: 'select',
                label: 'How it is taught',
                hasMany: true,
                options: ['In person', 'Online', 'Hybrid'],
                admin: { components: { Field: choice } },
              },
              {
                name: 'tags',
                type: 'text',
                label: 'Tags',
                hasMany: true,
                admin: { description: 'Press Enter after each one.' },
              },
            ]),
          ],
        },
        {
          label: 'What students learn',
          fields: [
            card('What students will learn', [lines('outcomes', 'One point per line', 'outcome')]),
          ],
        },
        {
          label: 'Show on website',
          fields: [
            card('Where it shows', [
              {
                name: 'active',
                type: 'checkbox',
                label: 'Show on the website',
                defaultValue: true,
                index: true,
              },
              {
                name: 'featuredOnHome',
                type: 'checkbox',
                label: 'Feature on the homepage',
                defaultValue: false,
              },
            ]),
            card('Search and sharing', [
              {
                name: 'seo',
                type: 'group',
                label: false,
                admin: { hideGutter: true, className: 'kv-plain-group' },
                fields: [
                  {
                    name: 'title',
                    type: 'text',
                    label: 'Title in search results',
                    admin: { description: 'Leave empty to use the page title.' },
                  },
                  {
                    name: 'description',
                    type: 'textarea',
                    label: 'Description',
                    admin: { rows: 3 },
                  },
                  {
                    name: 'image',
                    type: 'upload',
                    relationTo: 'media',
                    label: 'Photo when shared',
                  },
                ],
              },
            ]),
          ],
        },
      ],
    },
    {
      name: 'outcomes',
      type: 'array',
      admin: { hidden: true },
      fields: [{ name: 'outcome', type: 'text', required: true }],
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      admin: { hidden: true },
    },
    { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { hidden: true } },
  ],
}
