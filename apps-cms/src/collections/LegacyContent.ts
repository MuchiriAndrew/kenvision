import type { CollectionConfig } from 'payload'
import { BlocksFeature, EXPERIMENTAL_TableFeature, UploadFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import { can, hasSection, isSuper, superOnly } from '../access/roles'
import { also, card, choice, day, needed, row, staffField } from '../lib/fields'
import { slugify } from '../lib/intakes'
import { cleanLegacyHtml } from '../lib/wordpress/html'
import { lexicalToHtml, mediaIds } from '../lib/wordpress/lexical'

const templates = [
  { label: 'Article', value: 'article' },
  { label: 'Course', value: 'course' },
  { label: 'Event', value: 'event' },
  { label: 'Download', value: 'download' },
  { label: 'Page', value: 'page' },
  { label: 'Topic', value: 'topic' },
]
const is =
  (...values: string[]) =>
  (_: unknown, data: any) =>
    values.includes(data?.template)

const time = { date: { pickerAppearance: 'dayAndTime' as const, displayFormat: 'd MMM yyyy, h:mm a' } }

const bodyEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures.filter((feature) => !['upload', 'checklist', 'align', 'indent'].includes(feature.key)),
    EXPERIMENTAL_TableFeature(),
    UploadFeature({
      collections: {
        media: {
          fields: [
            { name: 'caption', type: 'text' },
            { name: 'align', type: 'select', defaultValue: 'center', options: [{ label: 'Full column', value: 'center' }, { label: 'Beside the text, left', value: 'left' }, { label: 'Beside the text, right', value: 'right' }] },
            { name: 'small', type: 'checkbox', label: 'Show small' },
          ],
        },
      },
    }),
    BlocksFeature({
      blocks: [
        { slug: 'gallery', interfaceName: 'LegacyGalleryBlock', labels: { singular: 'Photo gallery', plural: 'Photo galleries' }, fields: [{ name: 'images', type: 'array', minRows: 1, fields: [{ name: 'image', type: 'upload', relationTo: 'media', required: true }, { name: 'caption', type: 'text' }] }] },
        { slug: 'videoEmbed', interfaceName: 'LegacyVideoEmbedBlock', labels: { singular: 'YouTube or Vimeo video', plural: 'YouTube or Vimeo videos' }, fields: [{ name: 'url', type: 'text', required: true }, { name: 'caption', type: 'text' }] },
        { slug: 'videoFile', interfaceName: 'LegacyVideoFileBlock', labels: { singular: 'Uploaded video', plural: 'Uploaded videos' }, fields: [{ name: 'file', type: 'upload', relationTo: 'media', required: true }, { name: 'caption', type: 'text' }] },
      ],
    }),
  ],
})

export const LegacyContent: CollectionConfig = {
  slug: 'legacy-content',
  labels: { singular: 'Article', plural: 'Articles' },
  admin: {
    group: 'Website',
    useAsTitle: 'title',
    listSearchableFields: ['title', 'path', 'sourceKey'],
    preview: ({ doc }: any) => !doc ? null : `${process.env.SITE_URL || 'http://localhost:3000'}${doc.path || '/'}${doc.published ? '' : `?legacyPreview=${encodeURIComponent(process.env.PAYLOAD_PREVIEW_SECRET || '')}`}`,
  },
  access: {
    read: ({ req }) => (can(req.user, 'website') || Boolean(process.env.PAYLOAD_PREVIEW_SECRET && req.headers.get('x-kenvision-preview') === process.env.PAYLOAD_PREVIEW_SECRET) ? true : { published: { equals: true } }),
    create: hasSection('website'),
    update: hasSection('website'),
    delete: hasSection('website'),
  },
  hooks: {
    beforeValidate: [
      ({ data, operation }) => {
        if (data?.path && data.path !== '/' && !/\.[a-z0-9]{2,5}$/i.test(data.path) && !data.path.endsWith('/')) data.path += '/'
        if (operation === 'create' && data && !data.path && data.title) data.path = `/${slugify(data.title)}/`
        if (operation === 'create' && data && !data.sourceKey) data.sourceKey = `cms:${crypto.randomUUID()}`
        return data
      },
    ],
    beforeChange: [
      async ({ data, originalDoc, req }) => {
        const mode = data.contentMode || originalDoc?.contentMode
        if (mode === 'richText') {
          const body = 'body' in data ? data.body : originalDoc?.body
          const ids = mediaIds(body)
          const media = ids.length ? (await req.payload.find({ collection: 'media', where: { id: { in: ids } }, limit: ids.length, depth: 0, overrideAccess: true, req })).docs : []
          data.bodyHtml = body ? cleanLegacyHtml(lexicalToHtml(body, new Map(media.map((x) => [Number(x.id), x])))) : ''
        } else if (data.bodyHtml != null) data.bodyHtml = cleanLegacyHtml(data.bodyHtml)
        return data
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [
            card('Content', [
              { name: 'title', type: 'text', label: 'Title', required: true, ...needed('Add a title') },
              {
                name: 'template',
                type: 'select',
                label: 'Type',
                defaultValue: 'article',
                index: true,
                options: templates,
                admin: { components: { Field: { path: choice, clientProps: { fixed: ['topic'] } } } },
              },
              {
                name: 'excerpt',
                type: 'textarea',
                label: 'Short introduction',
                admin: {
                  description: 'Shown under the title, on cards and in search results.',
                  rows: 3,
                },
              },
              { name: 'featuredImage', type: 'upload', relationTo: 'media', label: 'Main photo' },
              {
                name: 'body',
                type: 'richText',
                label: 'Page content',
                editor: bodyEditor,
                admin: {
                  condition: (_, data) => data.contentMode !== 'html',
                  description: 'Everything visitors see on the page is edited here.',
                },
              },
              {
                name: 'bodyHtml',
                type: 'code',
                label: 'Page content',
                admin: {
                  language: 'html',
                  condition: (_, data) => data.contentMode === 'html',
                  description:
                    'Everything visitors see on the page is edited here. This page is written in HTML. Scripts are removed when you save.',
                },
              },
              {
                name: 'downloads',
                type: 'array',
                label: 'Files to download',
                labels: { singular: 'File', plural: 'Files' },
                fields: [
                  { name: 'label', type: 'text', label: 'Name', required: true, ...needed('Name the file') },
                  {
                    name: 'file',
                    type: 'upload',
                    relationTo: 'media',
                    label: 'File',
                    required: true,
                    ...needed('Choose a file'),
                  },
                ],
              },
              {
                name: 'published',
                type: 'checkbox',
                label: 'Show on the website',
                defaultValue: false,
                index: true,
              },
            ]),
          ],
        },
        {
          label: 'Dates and booking',
          admin: { condition: is('event', 'course') },
          fields: [
            card('For events and classes', [
              {
                name: 'details',
                type: 'group',
                label: false,
                admin: { hideGutter: true, className: 'kv-plain-group' },
                fields: [
                  row(
                    { name: 'startsAt', type: 'date', label: 'Starts', index: true, admin: time },
                    { name: 'endsAt', type: 'date', label: 'Ends', index: true, admin: time },
                  ),
                  row(
                    {
                      name: 'fee',
                      type: 'text',
                      label: 'Fee',
                      admin: { description: 'As it should appear, for example KES 15,000' },
                    },
                    { name: 'venue', type: 'text', label: 'Venue' },
                  ),
                  { name: 'address', type: 'text', label: 'Address' },
                  {
                    name: 'intake',
                    type: 'relationship',
                    relationTo: 'intakes',
                    label: 'Linked intake',
                    admin: {
                      allowCreate: false,
                      allowEdit: false,
                      description: 'Sends the Book button to this class.',
                    },
                  },
                ],
              },
              {
                name: 'badge',
                type: 'text',
                label: 'Label',
                admin: { description: 'For example, New' },
              },
            ]),
          ],
        },
        {
          label: 'Address and search',
          fields: [
            card('Web address', [
              {
                name: 'path',
                type: 'text',
                label: 'Address',
                required: true,
                unique: true,
                index: true,
                ...also(
                  (value) => /^\/(?!\/)[^?#\s]*$/.test(value) || 'Start with /, and leave out spaces, ? and #',
                  needed('Add the web address'),
                ),
              },
              {
                name: 'redirectTo',
                type: 'text',
                label: 'Send visitors to another page',
                validate: (value: unknown) =>
                  !value ||
                  (typeof value === 'string' &&
                    value.startsWith('/') &&
                    !value.startsWith('//') &&
                    !/[\\\r\n]/.test(value)) ||
                  'Start with a single /, for example /courses',
                admin: { description: 'Optional.' },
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
                  { name: 'description', type: 'textarea', label: 'Description', admin: { rows: 3 } },
                  { name: 'image', type: 'upload', relationTo: 'media', label: 'Photo when shared' },
                ],
              },
            ]),
            card('Where it is listed', [
              {
                name: 'topics',
                type: 'relationship',
                relationTo: 'legacy-content',
                hasMany: true,
                label: 'Filed under',
                filterOptions: { template: { in: ['topic', 'page'] } },
                admin: { allowCreate: false, allowEdit: false },
              },
              {
                name: 'publishedAt',
                type: 'date',
                label: 'Date shown on the page',
                index: true,
                admin: day,
              },
              {
                name: 'listing',
                type: 'select',
                label: 'List to add under the page content',
                options: [
                  { label: 'Articles', value: 'articles' },
                  { label: 'Courses', value: 'courses' },
                  { label: 'Upcoming training sessions', value: 'events' },
                  { label: 'Downloads', value: 'downloads' },
                ],
                admin: { condition: is('page') },
              },
            ]),
          ],
        },
        {
          label: 'Old website',
          admin: { condition: (_, __, { user }) => isSuper(user) },
          fields: [
            card('Where it came from', [
              {
                name: 'contentMode',
                type: 'select',
                label: 'How the page content is written',
                defaultValue: 'richText',
                options: [
                  { label: 'HTML', value: 'html' },
                  { label: 'Text editor', value: 'richText' },
                ],
              },
              {
                name: 'originalExcerpt',
                type: 'textarea',
                label: 'Original summary',
                admin: { readOnly: true },
              },
              { name: 'reviewNotes', type: 'textarea', label: 'Review notes', access: { read: staffField } },
              { name: 'sourceUrl', type: 'text', label: 'Old address', admin: { readOnly: true } },
              { name: 'sourceType', type: 'text', index: true, admin: { hidden: true } },
              { name: 'sourceId', type: 'number', index: true, admin: { hidden: true } },
              {
                name: 'sourceKey',
                type: 'text',
                required: true,
                unique: true,
                index: true,
                admin: { hidden: true },
              },
              { name: 'sourceModifiedAt', type: 'date', admin: { hidden: true } },
              { name: 'importHash', type: 'text', admin: { hidden: true } },
            ]),
          ],
        },
      ],
    },
  ],
}
export const LegacyAssets: CollectionConfig = {
  slug: 'legacy-assets',
  labels: { singular: 'Original file address', plural: 'Original file addresses' },
  admin: { group: 'Admin', useAsTitle: 'path', defaultColumns: ['path', 'file', 'updatedAt'] },
  access: { read: () => true, create: superOnly, update: superOnly, delete: superOnly },
  fields: [{ name: 'path', type: 'text', required: true, unique: true, index: true }, { name: 'file', type: 'upload', relationTo: 'media', required: true }, { name: 'sourceId', type: 'number' }, { name: 'sourceUrl', type: 'text' }, { name: 'sourceHash', type: 'text' }],
}
