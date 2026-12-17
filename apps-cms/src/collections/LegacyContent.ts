import type { CollectionConfig } from 'payload'
import { BlocksFeature, EXPERIMENTAL_TableFeature, UploadFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import { hasRole, isRole } from '../access/roles'
import { cleanLegacyHtml } from '../lib/wordpress/html'
import { lexicalToHtml, mediaIds } from '../lib/wordpress/lexical'

const templates = [
  { label: 'Article', value: 'article' },
  { label: 'Course', value: 'course' },
  { label: 'Training session (dated)', value: 'event' },
  { label: 'Download', value: 'download' },
  { label: 'Page', value: 'page' },
  { label: 'Topic / category', value: 'topic' },
]
const is = (...values: string[]) => (_: unknown, data: any) => values.includes(data?.template)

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
  labels: { singular: 'Article, course or page', plural: 'Articles, courses & pages' },
  admin: {
    group: 'Website',
    useAsTitle: 'title',
    defaultColumns: ['title', 'template', 'path', 'published', 'updatedAt'],
    listSearchableFields: ['title', 'path', 'sourceKey'],
    description: 'Everything brought over from the previous website. Each entry keeps its original address so shared links keep working.',
    preview: ({ doc }: any) => `${process.env.SITE_URL || 'http://localhost:3000'}${doc.path || '/'}${doc.published ? '' : `?legacyPreview=${encodeURIComponent(process.env.PAYLOAD_PREVIEW_SECRET || '')}`}`,
  },
  access: {
    read: ({ req }) => (isRole(req.user, 'admin', 'editor') || Boolean(process.env.PAYLOAD_PREVIEW_SECRET && req.headers.get('x-kenvision-preview') === process.env.PAYLOAD_PREVIEW_SECRET) ? true : { published: { equals: true } }),
    create: hasRole('admin', 'editor'),
    update: hasRole('admin', 'editor'),
    delete: hasRole('admin'),
  },
  hooks: {
    beforeValidate: [
      ({ data, operation }) => {
        if (data?.path && (!data.path.startsWith('/') || data.path.includes('?') || data.path.includes('#'))) throw Error('Use a URL path beginning with /, without query strings.')
        if (data?.path && data.path !== '/' && !/\.[a-z0-9]{2,5}$/i.test(data.path) && !data.path.endsWith('/')) data.path += '/'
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
    { name: 'title', type: 'text', required: true },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [
            { name: 'excerpt', type: 'textarea', label: 'Short introduction', admin: { description: 'One or two sentences. Shown under the title, on cards and in search results.' } },
            { name: 'featuredImage', type: 'upload', relationTo: 'media', label: 'Main image' },
            { name: 'body', type: 'richText', label: 'Page content', editor: bodyEditor, admin: { condition: (_, data) => data.contentMode !== 'html' } },
            { name: 'bodyHtml', type: 'code', label: 'Page content (HTML)', admin: { language: 'html', condition: (_, data) => data.contentMode === 'html', description: 'Scripts and unsafe markup are removed on save.' } },
            { name: 'downloads', type: 'array', label: 'Files to download', fields: [{ name: 'label', type: 'text', required: true }, { name: 'file', type: 'upload', relationTo: 'media', required: true }] },
          ],
        },
        {
          label: 'Dates & booking',
          admin: { condition: is('event', 'course') },
          fields: [
            { name: 'badge', type: 'text', label: 'Offer label', admin: { description: 'For example “KES 5K off”. Leave empty when there is no offer.' } },
            {
              name: 'details',
              type: 'group',
              label: false,
              fields: [
                { type: 'row', fields: [{ name: 'startsAt', type: 'date', index: true, admin: { date: { pickerAppearance: 'dayAndTime' } } }, { name: 'endsAt', type: 'date', index: true, admin: { date: { pickerAppearance: 'dayAndTime' } } }] },
                { name: 'fee', type: 'text', admin: { description: 'As it should appear, for example “KES 15,000”.' } },
                { type: 'row', fields: [{ name: 'venue', type: 'text' }, { name: 'address', type: 'text' }] },
                { name: 'intake', type: 'relationship', relationTo: 'intakes', admin: { description: 'When linked, visitors can apply for this intake directly from the page.' } },
              ],
            },
          ],
        },
        {
          label: 'Address & SEO',
          fields: [
            { name: 'path', type: 'text', required: true, unique: true, index: true, label: 'Web address', admin: { description: 'The part after the domain. Keep it unchanged so links already shared on social media keep working.' } },
            { name: 'redirectTo', type: 'text', label: 'Forward visitors to', validate: (value: unknown) => !value || (typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !/[\\\r\n]/.test(value)) || 'Use a same-site path beginning with a single /.', admin: { description: 'Only for old addresses. Leave empty for normal pages.' } },
            { name: 'seo', type: 'group', fields: [{ name: 'title', type: 'text' }, { name: 'description', type: 'textarea' }] },
          ],
        },
        {
          label: 'Import record',
          fields: [
            { name: 'contentMode', type: 'select', defaultValue: 'richText', options: [{ label: 'HTML', value: 'html' }, { label: 'Rich text editor', value: 'richText' }] },
            { name: 'originalExcerpt', type: 'textarea', label: 'Original summary', admin: { readOnly: true } },
            { name: 'reviewNotes', type: 'textarea' },
            { name: 'sourceUrl', type: 'text', admin: { readOnly: true } },
            { name: 'sourceType', type: 'text', index: true, admin: { readOnly: true } },
            { name: 'sourceId', type: 'number', index: true, admin: { readOnly: true } },
            { name: 'sourceKey', type: 'text', required: true, unique: true, index: true, admin: { readOnly: true } },
            { name: 'sourceModifiedAt', type: 'date', admin: { readOnly: true } },
            { name: 'importHash', type: 'text', admin: { readOnly: true } },
          ],
        },
      ],
    },
    { name: 'published', type: 'checkbox', defaultValue: false, index: true, admin: { position: 'sidebar' } },
    { name: 'template', type: 'select', defaultValue: 'article', index: true, options: templates, admin: { position: 'sidebar', description: 'Decides the page layout.' } },
    { name: 'listing', type: 'select', options: [{ label: 'Articles', value: 'articles' }, { label: 'Courses', value: 'courses' }, { label: 'Upcoming training sessions', value: 'events' }, { label: 'Downloads', value: 'downloads' }], admin: { position: 'sidebar', condition: is('page'), description: 'Adds an automatic list under the page content.' } },
    { name: 'topics', type: 'relationship', relationTo: 'legacy-content', hasMany: true, label: 'Filed under', filterOptions: { template: { in: ['topic', 'page'] } }, admin: { position: 'sidebar' } },
    { name: 'publishedAt', type: 'date', index: true, admin: { position: 'sidebar' } },
  ],
}
export const LegacyAssets: CollectionConfig = {
  slug: 'legacy-assets',
  labels: { singular: 'Original file address', plural: 'Original file addresses' },
  admin: { group: 'Website', useAsTitle: 'path', defaultColumns: ['path', 'file', 'updatedAt'] },
  access: { read: () => true, create: hasRole('admin', 'editor'), update: hasRole('admin', 'editor'), delete: hasRole('admin') },
  fields: [{ name: 'path', type: 'text', required: true, unique: true, index: true }, { name: 'file', type: 'upload', relationTo: 'media', required: true }, { name: 'sourceId', type: 'number' }, { name: 'sourceUrl', type: 'text' }, { name: 'sourceHash', type: 'text' }],
}
