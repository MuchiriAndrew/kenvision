import type { CollectionConfig } from 'payload'
import { hasRole, isRole } from '../access/roles'

export const Intakes: CollectionConfig = {
  slug: 'intakes',
  admin: {
    group: 'Training',
    useAsTitle: 'name',
    defaultColumns: ['name', 'startsAt', 'status', 'updatedAt'],
  },
  access: {
    read: () => true,
    create: hasRole('admin', 'registrar'),
    update: hasRole('admin', 'registrar', 'editor'),
    delete: hasRole('admin'),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data?.code && !data.slug)
          data.slug = data.code.toLowerCase().replace(/[^a-z0-9]+/g, '-')
        return data
      },
    ],
  },
  fields: [
    {
      name: 'seatsTaken',
      type: 'number',
      virtual: true,
      admin: { readOnly: true },
      hooks: {
        afterRead: [
          async ({ data, req }) =>
            data?.id
              ? (
                  await req.payload.count({
                    collection: 'enrollments',
                    where: {
                      and: [
                        { intake: { equals: data.id } },
                        { status: { in: ['confirmed', 'in-progress', 'completed'] } },
                      ],
                    },
                    overrideAccess: true,
                    req,
                  })
                ).totalDocs
              : 0,
        ],
      },
    },
    { name: 'slug', type: 'text', unique: true, index: true },
    { name: 'name', type: 'text', required: true },
    {
      name: 'startsAt',
      access: { update: ({ req }) => isRole(req.user, 'admin', 'registrar') },
      type: 'date',
      required: true,
      index: true,
    },
    {
      name: 'endsAt',
      access: { update: ({ req }) => isRole(req.user, 'admin', 'registrar') },
      type: 'date',
    },
    {
      name: 'registrationDeadline',
      access: { update: ({ req }) => isRole(req.user, 'admin', 'registrar') },
      type: 'date',
    },
    {
      name: 'code',
      access: { update: ({ req }) => isRole(req.user, 'admin', 'registrar') },
      type: 'text',
      index: true,
    },
    { name: 'category', type: 'text', index: true },
    { name: 'venue', type: 'text' },
    { name: 'partnerLabel', type: 'text' },
    { name: 'hours', type: 'text' },
    { name: 'duration', type: 'text' },
    { name: 'overview', type: 'textarea' },
    { name: 'audience', type: 'textarea' },
    { name: 'requirements', type: 'textarea' },
    {
      name: 'dailyPlan',
      type: 'array',
      fields: [
        { name: 'day', type: 'text', required: true },
        { name: 'dateLabel', type: 'text' },
        { name: 'topic', type: 'textarea', required: true },
      ],
    },
    {
      name: 'included',
      type: 'array',
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'description', type: 'textarea' },
      ],
    },
    {
      name: 'bookingPolicies',
      type: 'array',
      fields: [{ name: 'policy', type: 'textarea', required: true }],
    },
    { name: 'heroImage', type: 'upload', relationTo: 'media' },
    {
      name: 'fee',
      access: { update: ({ req }) => isRole(req.user, 'admin', 'registrar') },
      type: 'number',
      min: 0,
    },
    {
      name: 'currency',
      access: { update: ({ req }) => isRole(req.user, 'admin', 'registrar') },
      type: 'select',
      defaultValue: 'KES',
      options: ['KES', 'USD'],
    },
    {
      name: 'seatLimit',
      access: { update: ({ req }) => isRole(req.user, 'admin', 'registrar') },
      type: 'number',
      min: 1,
    },
    {
      name: 'status',
      access: { update: ({ req }) => isRole(req.user, 'admin', 'registrar') },
      admin: { components: { Cell: '/components/admin/StatusCell#StatusCell' } },
      type: 'select',
      required: true,
      defaultValue: 'open',
      options: ['open', 'filling', 'full', 'closed', 'draft'],
    },
    { name: 'courses', type: 'relationship', relationTo: 'courses', hasMany: true },
    { name: 'published', type: 'checkbox', defaultValue: true },
  ],
}
