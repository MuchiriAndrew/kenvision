import { pageBlocks } from '../blocks/pageBlocks'
import type { CollectionConfig } from 'payload'
import { hasRole, isRole } from '../access/roles'

export const ContentPages: CollectionConfig = {
  slug: 'content-pages',
  admin: {
    group: 'Website',
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'updatedAt'],
    preview: ({ doc }) => {
      const pageDoc = doc as { slug?: string }
      const siteURL = process.env.SITE_URL || process.env.NUXT_PUBLIC_SITE_URL || 'http://localhost:3000'
      const secret = process.env.PAYLOAD_PREVIEW_SECRET
      if (!secret || typeof pageDoc.slug !== 'string') return null
      const path = pageDoc.slug === 'home' ? '/' : `/${pageDoc.slug}`
      return `${siteURL}${path}?preview=${encodeURIComponent(secret)}`
    },
  },
  access: {
    read: ({ req }) =>
      isRole(req.user, 'admin', 'editor') ||
      Boolean(
        process.env.PAYLOAD_PREVIEW_SECRET &&
        req.headers.get('x-kenvision-preview') === process.env.PAYLOAD_PREVIEW_SECRET,
      )
        ? true
        : { _status: { equals: 'published' } },
    create: hasRole('admin', 'editor'),
    update: hasRole('admin', 'editor'),
    delete: hasRole('admin'),
  },
  versions: { drafts: { autosave: { interval: 1500 } }, maxPerDoc: 30 },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
    {
      name: 'renderMode',
      type: 'select',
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
      admin: { condition: (_, siblingData) => siblingData.renderMode === 'prototype' },
    },
    {
      name: 'copyOverrides',
      type: 'array',
      admin: { condition: (_, siblingData) => siblingData.renderMode === 'prototype' },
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
    { name: 'navigationLabel', type: 'text' },
    { name: 'summary', type: 'textarea' },
    {
      name: 'hero',
      type: 'group',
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
      admin: { condition: (_, siblingData) => siblingData.slug === 'home' },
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
    {
      name: 'sections',
      type: 'blocks',
      blocks: [
        ...pageBlocks,
        {
          slug: 'text',
          labels: { singular: 'Text section', plural: 'Text sections' },
          fields: [
            { name: 'heading', type: 'text' },
            { name: 'body', type: 'richText', required: true },
          ],
        },
        {
          slug: 'imageText',
          labels: { singular: 'Image and text', plural: 'Image and text sections' },
          fields: [
            { name: 'heading', type: 'text', required: true },
            { name: 'body', type: 'richText' },
            { name: 'image', type: 'upload', relationTo: 'media' },
            {
              name: 'imageSide',
              type: 'select',
              defaultValue: 'right',
              options: ['left', 'right'],
            },
          ],
        },
        {
          slug: 'cards',
          labels: { singular: 'Card grid', plural: 'Card grids' },
          fields: [
            { name: 'heading', type: 'text' },
            {
              name: 'cards',
              type: 'array',
              fields: [
                { name: 'title', type: 'text', required: true },
                { name: 'body', type: 'textarea' },
                { name: 'image', type: 'upload', relationTo: 'media' },
                { name: 'url', type: 'text' },
              ],
            },
          ],
        },
        {
          slug: 'callToAction',
          labels: { singular: 'Call to action', plural: 'Calls to action' },
          fields: [
            { name: 'heading', type: 'text', required: true },
            { name: 'body', type: 'textarea' },
            { name: 'label', type: 'text' },
            { name: 'url', type: 'text' },
          ],
        },
      ],
    },
    {
      name: 'seo',
      type: 'group',
      fields: [
        { name: 'title', type: 'text' },
        { name: 'description', type: 'textarea' },
        { name: 'image', type: 'upload', relationTo: 'media' },
      ],
    },
  ],
}
