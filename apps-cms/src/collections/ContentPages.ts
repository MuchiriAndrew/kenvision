import { type CollectionConfig, type Where } from 'payload'
import { can, hasSection, nobody } from '../access/roles'
import { olderBlocks, pageBlocks } from '../blocks/pageBlocks'
import { also, card, needed, row } from '../lib/fields'
import { slugify } from '../lib/intakes'
import { movedAddress } from '../lib/redirects'

const PREVIEW = 'x-kenvision-preview'

export const ContentPages: CollectionConfig = {
  slug: 'content-pages',
  labels: { singular: 'Page', plural: 'Pages' },
  admin: {
    group: 'Website',
    useAsTitle: 'title',
    preview: ({ doc }) => {
      const pageDoc = (doc || {}) as { slug?: string }
      const siteURL =
        process.env.SITE_URL || process.env.NUXT_PUBLIC_SITE_URL || 'http://localhost:3000'
      const secret = process.env.PAYLOAD_PREVIEW_SECRET
      if (!secret || typeof pageDoc.slug !== 'string') return null
      const path = pageDoc.slug === 'home' ? '/' : `/${pageDoc.slug}`
      return `${siteURL}${path}?preview=${encodeURIComponent(secret)}`
    },
  },
  access: {
    read: ({ req }) =>
      can(req.user, 'website') ||
      Boolean(
        process.env.PAYLOAD_PREVIEW_SECRET &&
        req.headers.get(PREVIEW) === process.env.PAYLOAD_PREVIEW_SECRET,
      ) ||
      ({
        // BIN-4: an archived page is a page that does not exist, as far as visitors can tell.
        and: [{ _status: { equals: 'published' } }, { archivedAt: { exists: false } }],
      } as Where),
    create: hasSection('website'),
    update: hasSection('website'),
    delete: nobody,
  },
  // SAVE-6: nothing saves by itself. Drafts and earlier versions are kept.
  versions: { drafts: { validate: true }, maxPerDoc: 30 },
  hooks: {
    beforeValidate: [
      ({ data, operation, originalDoc }) => {
        if (!data) return data
        if (operation === 'create' && !data.slug && data.title) data.slug = data.title
        if (typeof data.slug === 'string' && data.slug !== originalDoc?.slug)
          data.slug = data.slug.split('/').map(slugify).filter(Boolean).join('/')
        return data
      },
    ],
    afterChange: [
      async ({ doc, operation, previousDoc, req }) => {
        // Only a page visitors could already open has an old address worth keeping.
        if (
          operation === 'update' &&
          doc._status === 'published' &&
          previousDoc?.slug &&
          previousDoc.slug !== doc.slug
        )
          await movedAddress(req, `/${previousDoc.slug}`, `/${doc.slug}`)
        return doc
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Sections',
          fields: [
            card('Page', [
              row(
                {
                  name: 'title',
                  type: 'text',
                  label: 'Page name',
                  required: true,
                  ...needed('Add the page name'),
                },
                {
                  name: 'navigationLabel',
                  type: 'text',
                  label: 'Name in menus',
                  admin: { description: 'Leave empty to use the page name.' },
                },
              ),
              {
                name: 'summary',
                type: 'textarea',
                label: 'Summary',
                admin: { hidden: true },
              },
            ]),
            {
              name: 'sections',
              type: 'blocks',
              label: 'Sections',
              labels: { singular: 'a section', plural: 'sections' },
              admin: { className: 'kv-sections', initCollapsed: false },
              blocks: [...pageBlocks, ...olderBlocks],
            },
          ],
        },
        {
          label: 'Address and search',
          fields: [
            card('Web address', [
              {
                name: 'slug',
                type: 'text',
                label: 'Address',
                required: true,
                unique: true,
                index: true,
                admin: { description: 'Changing this also redirects the old address.' },
                ...also(
                  (value, { previousValue }) =>
                    previousValue !== 'home' || value === 'home' || 'The Home page keeps its address',
                  needed('Add the web address'),
                ),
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
    // Left from the first design. The website no longer reads any of it, and nothing stored is dropped.
    {
      name: 'renderMode',
      type: 'select',
      admin: { hidden: true },
      required: true,
      defaultValue: 'native',
      options: [
        { label: 'Original Figma Make screen', value: 'prototype' },
        { label: 'Nuxt content page', value: 'native' },
      ],
    },
    {
      name: 'prototypeFile',
      type: 'text',
      admin: { hidden: true },
    },
    {
      name: 'copyOverrides',
      type: 'array',
      admin: { hidden: true },
      fields: [
        {
          name: 'label',
          type: 'text',
          required: true,
          admin: { description: 'Editor-facing name for this text slot.' },
        },
        {
          name: 'target',
          type: 'select',
          required: true,
          defaultValue: 'h2',
          options: [
            'h1',
            'h2',
            'h3',
            'p',
            'a',
            'button',
            'label',
            'th',
            'td',
            'small',
            'strong',
            'li',
            'summary',
          ],
        },
        { name: 'index', type: 'number', required: true, min: 0, defaultValue: 0 },
        { name: 'content', type: 'textarea', required: true },
      ],
    },
    {
      name: 'hero',
      type: 'group',
      admin: { hidden: true },
      fields: [
        { name: 'eyebrow', type: 'text' },
        { name: 'heading', type: 'text' },
        { name: 'body', type: 'textarea' },
        { name: 'image', type: 'upload', relationTo: 'media' },
        { name: 'primaryLabel', type: 'text' },
        { name: 'primaryUrl', type: 'text' },
        { name: 'secondaryLabel', type: 'text' },
        { name: 'secondaryUrl', type: 'text' },
      ],
    },
    {
      name: 'homeContent',
      type: 'group',
      admin: { hidden: true },
      fields: [
        { name: 'scheduleHeading', type: 'text' },
        { name: 'servicesHeading', type: 'text' },
        { name: 'servicesBody', type: 'textarea' },
        {
          name: 'services',
          type: 'array',
          fields: [{ name: 'label', type: 'text', required: true }],
        },
        { name: 'intakesEyebrow', type: 'text' },
        { name: 'intakesHeading', type: 'text' },
        { name: 'stepsHeading', type: 'text' },
        {
          name: 'steps',
          type: 'array',
          fields: [
            { name: 'number', type: 'text', required: true },
            { name: 'title', type: 'text', required: true },
            { name: 'body', type: 'textarea' },
          ],
        },
        { name: 'disciplinesEyebrow', type: 'text' },
        { name: 'disciplinesHeading', type: 'text' },
        { name: 'disciplinesBody', type: 'textarea' },
        {
          name: 'disciplines',
          type: 'array',
          fields: [
            { name: 'title', type: 'text', required: true },
            { name: 'body', type: 'textarea' },
          ],
        },
        { name: 'trustEyebrow', type: 'text' },
        { name: 'trustHeading', type: 'text' },
        { name: 'trustBody', type: 'textarea' },
        {
          name: 'countries',
          type: 'array',
          fields: [{ name: 'name', type: 'text', required: true }],
        },
        { name: 'ctaHeading', type: 'text' },
        { name: 'ctaBody', type: 'textarea' },
      ],
    },
  ],
}
