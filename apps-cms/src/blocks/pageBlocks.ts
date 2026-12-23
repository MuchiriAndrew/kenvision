import type { Block, Field } from 'payload'
import { choice, needed } from '../lib/fields'

const text = (name: string, label: string, required?: string): Field => ({
  name,
  type: 'text',
  label,
  ...(required ? { required: true, ...needed(required) } : {}),
})
const heading = text('heading', 'Heading')
const area = (name = 'body', label = 'Text'): Field => ({ name, type: 'textarea', label, admin: { rows: 4 } })
const image: Field = { name: 'image', type: 'upload', relationTo: 'media', label: 'Photo' }
const rows = (name: string, singular: string, plural: string, fields: Field[]): Field => ({
  name,
  type: 'array',
  label: plural,
  labels: { singular, plural },
  fields,
})
const buttons = rows('links', 'Button', 'Buttons', [
  { type: 'row', fields: [text('label', 'Button text'), text('url', 'Opens page')] },
])
const side: Field = {
  name: 'imageSide',
  type: 'select',
  label: 'Photo goes on the',
  options: [
    { label: 'Left', value: 'left' },
    { label: 'Right', value: 'right' },
  ],
  admin: { components: { Field: choice } },
}
/** Every section can be taken off the page without losing what is written in it. */
const shown: Field = {
  name: 'hidden',
  type: 'checkbox',
  label: 'Hidden',
  defaultValue: false,
  admin: { components: { Field: '/components/admin/form/ShowSection#ShowSection' } },
}
const block = (slug: string, name: string, fields: Field[]): Block => ({
  slug,
  labels: { singular: name, plural: name },
  admin: { components: { Label: '/components/admin/form/SectionLabel#SectionLabel' } },
  fields: [...fields, shown],
})

export const pageBlocks: Block[] = [
  block('hero', 'Top banner', [
    text('eyebrow', 'Small text above the heading'),
    text('title', 'Heading', 'Add a heading'),
    area('lead'),
    buttons,
    image,
    {
      name: 'variant',
      type: 'select',
      label: 'Look',
      options: [
        { label: 'Dark', value: 'dark' },
        { label: 'Light', value: 'light' },
        { label: 'Photo behind the text', value: 'image' },
      ],
      admin: { components: { Field: choice } },
    },
  ]),
  block('stats', 'Numbers', [
    rows('items', 'Number', 'Numbers', [
      {
        type: 'row',
        fields: [
          text('value', 'Number', 'Add the number'),
          text('label', 'What it counts', 'Write what it counts'),
        ],
      },
    ]),
  ]),
  block('cardGrid', 'Cards', [
    heading,
    text('category', 'Course category'),
    rows('cards', 'Card', 'Cards', [text('title', 'Title'), area(), image, text('url', 'Opens page')]),
  ]),
  block('steps', 'Steps', [
    heading,
    rows('items', 'Step', 'Steps', [
      { type: 'row', fields: [text('number', 'Number'), text('title', 'Title')] },
      area(),
    ]),
  ]),
  block('nextIntakes', 'Next intakes', [
    heading,
    {
      name: 'limit',
      type: 'number',
      label: 'How many classes to show',
      defaultValue: 3,
      admin: { description: 'Shows the next classes from Intakes.' },
    },
  ]),
  block('disciplines', 'Disciplines', [
    heading,
    rows('items', 'Discipline', 'Disciplines', [
      text('title', 'Title'),
      area(),
      image,
      text('url', 'Opens page'),
    ]),
  ]),
  block('clientsStrip', 'Clients', [
    { ...heading, admin: { description: 'Logos come from Clients.' } } as Field,
  ]),
  block('testimonials', 'Testimonials', [
    { ...heading, admin: { description: 'Quotes come from Testimonials.' } } as Field,
  ]),
  block('split', 'Text and photo', [heading, { name: 'body', type: 'richText', label: 'Text' }, image, side]),
  block('timeline', 'Timeline', [
    heading,
    rows('items', 'Moment', 'Moments', [
      { type: 'row', fields: [text('year', 'Year'), text('title', 'Title')] },
      area(),
      image,
    ]),
  ]),
  block('team', 'Team', [{ ...heading, admin: { description: 'People come from Team.' } } as Field]),
  block('faq', 'Questions and answers', [
    heading,
    rows('items', 'Question', 'Questions', [
      text('question', 'Question', 'Write the question'),
      { name: 'answer', type: 'richText', label: 'Answer', required: true },
    ]),
  ]),
  block('policySections', 'Policies', [
    heading,
    rows('items', 'Policy', 'Policies', [
      text('title', 'Title', 'Add a title'),
      { name: 'body', type: 'richText', label: 'Text', required: true },
    ]),
  ]),
  block('formEmbed', 'Form', [
    heading,
    {
      name: 'formType',
      type: 'select',
      label: 'Which form',
      required: true,
      options: [
        { label: 'Contact', value: 'contact' },
        { label: 'Team training', value: 'corporate' },
        { label: 'Site survey', value: 'site-survey' },
      ],
      admin: { components: { Field: choice } },
      ...needed('Choose a form'),
    },
  ]),
  block('ctaBand', 'Closing banner', [heading, area(), image, buttons]),
]
/** Older sections. They had no way to be hidden, so they gain none here. */
const plain = (slug: string, name: string, fields: Field[]): Block => {
  const made = block(slug, name, fields)
  return { ...made, fields }
}
export const olderBlocks: Block[] = [
  plain('text', 'Text', [heading, { name: 'body', type: 'richText', label: 'Text', required: true }]),
  plain('imageText', 'Photo and text', [
    text('heading', 'Heading', 'Add a heading'),
    { name: 'body', type: 'richText', label: 'Text' },
    image,
    { ...side, defaultValue: 'right' } as Field,
  ]),
  plain('cards', 'Card list', [
    heading,
    rows('cards', 'Card', 'Cards', [
      text('title', 'Title', 'Add a title'),
      area(),
      image,
      text('url', 'Opens page'),
    ]),
  ]),
  plain('callToAction', 'Call to action', [
    text('heading', 'Heading', 'Add a heading'),
    area(),
    { type: 'row', fields: [text('label', 'Button text'), text('url', 'Opens page')] },
  ]),
]
