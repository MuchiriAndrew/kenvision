import type { Block } from 'payload'
const text = (name: string, required = false): any => ({ name, type: 'text', required })
const image: any = { name: 'image', type: 'upload', relationTo: 'media' }
const links: any = { name: 'links', type: 'array', fields: [text('label'), text('url')] }
export const pageBlocks: Block[] = [
  {
    slug: 'hero',
    fields: [
      text('eyebrow'),
      text('title', true),
      { name: 'lead', type: 'textarea' },
      image,
      links,
      { name: 'variant', type: 'select', options: ['dark', 'light', 'image'] },
    ],
  },
  {
    slug: 'stats',
    fields: [{ name: 'items', type: 'array', fields: [text('value', true), text('label', true)] }],
  },
  {
    slug: 'cardGrid',
    fields: [
      text('heading'),
      { name: 'category', type: 'text' },
      {
        name: 'cards',
        type: 'array',
        fields: [text('title'), { name: 'body', type: 'textarea' }, image, text('url')],
      },
    ],
  },
  {
    slug: 'steps',
    fields: [
      text('heading'),
      {
        name: 'items',
        type: 'array',
        fields: [text('number'), text('title'), { name: 'body', type: 'textarea' }],
      },
    ],
  },
  {
    slug: 'nextIntakes',
    fields: [text('heading'), { name: 'limit', type: 'number', defaultValue: 3 }],
  },
  {
    slug: 'disciplines',
    fields: [
      text('heading'),
      {
        name: 'items',
        type: 'array',
        fields: [text('title'), { name: 'body', type: 'textarea' }, image, text('url')],
      },
    ],
  },
  { slug: 'clientsStrip', fields: [text('heading')] },
  { slug: 'testimonials', fields: [text('heading')] },
  {
    slug: 'split',
    fields: [
      text('heading'),
      { name: 'body', type: 'richText' },
      image,
      { name: 'imageSide', type: 'select', options: ['left', 'right'] },
    ],
  },
  {
    slug: 'timeline',
    fields: [
      text('heading'),
      {
        name: 'items',
        type: 'array',
        fields: [text('year'), text('title'), { name: 'body', type: 'textarea' }, image],
      },
    ],
  },
  { slug: 'team', fields: [text('heading')] },
  {
    slug: 'faq',
    fields: [
      text('heading'),
      {
        name: 'items',
        type: 'array',
        fields: [text('question', true), { name: 'answer', type: 'richText', required: true }],
      },
    ],
  },
  {
    slug: 'policySections',
    fields: [
      text('heading'),
      {
        name: 'items',
        type: 'array',
        fields: [text('title', true), { name: 'body', type: 'richText', required: true }],
      },
    ],
  },
  {
    slug: 'formEmbed',
    fields: [
      text('heading'),
      {
        name: 'formType',
        type: 'select',
        required: true,
        options: ['contact', 'corporate', 'site-survey'],
      },
    ],
  },
  { slug: 'ctaBand', fields: [text('heading'), { name: 'body', type: 'textarea' }, image, links] },
].map((block) => ({
  ...block,
  fields: [...block.fields, { name: 'hidden', type: 'checkbox', defaultValue: false }],
}))
