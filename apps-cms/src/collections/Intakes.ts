import { type CollectionConfig, type Where } from 'payload'
import { hasSection, idOf, isStaff, nobody } from '../access/roles'
import { classList, saveMarks } from '../lib/attendance'
import { issueForClass } from '../lib/certificates'
import { formatDate } from '../lib/dates'
import { actionEndpoint } from '../lib/endpoint'
import {
  also,
  amount,
  amountField,
  card,
  choice,
  day,
  lines,
  needed,
  row,
  saveLines,
  serverOnly,
} from '../lib/fields'
import {
  copyIntake,
  dateProblems,
  freeSlug,
  intakeState,
  openingProblems,
  placesTaken,
  setOpen,
} from '../lib/intakes'

/** INT-1 and INT-2. A draft or closed class may still be missing something. */
const allowed = (path: string) => (_: unknown, { data, req }: any) => {
  if (req.context?.archiving) return true
  const problems = dateProblems(data)
  if (['open', 'filling'].includes(data.status)) problems.push(...openingProblems(data))
  return problems.find((problem) => problem.path === path)?.message || true
}
const id = (req: any) => String(req.routeParams?.id)

export const Intakes: CollectionConfig = {
  slug: 'intakes',
  labels: { singular: 'Intake', plural: 'Intakes' },
  admin: { group: 'Training', useAsTitle: 'name' },
  access: {
    // A draft is nobody's business until it opens.
    read: ({ req }) =>
      isStaff(req.user) ||
      ({
        and: [
          { published: { equals: true } },
          { status: { not_equals: 'draft' } },
          // BIN-4. Students still see an archived class they were in.
          ...(req.user ? [] : [{ archivedAt: { exists: false } }]),
        ],
      } as Where),
    create: hasSection('courses'),
    update: hasSection('courses'),
    delete: nobody,
  },
  hooks: {
    beforeValidate: [
      async ({ data, operation, originalDoc, req }) => {
        if (!data) return data
        const course = idOf((data.courses ?? originalDoc?.courses)?.[0] ?? data.courses)
        const changed = course && String(course) !== String(idOf(originalDoc?.courses?.[0]) ?? '')
        const find = async (value: unknown): Promise<any> =>
          value
            ? req.payload.findByID({
                collection: 'courses',
                id: value as number,
                depth: 0,
                overrideAccess: true,
                req,
              })
            : null
        // The class takes its name from the course. A name somebody wrote by hand is left alone.
        if (course && (changed || !(data.name ?? originalDoc?.name))) {
          const [now, before] = [await find(course), await find(idOf(originalDoc?.courses?.[0]))]
          const name = data.name ?? originalDoc?.name
          if (!name || name === before?.title) data.name = now.title
          data.category ??= originalDoc?.category ?? now.category
        }
        // The class page needs an address. It is made once and then kept, so shared links go on working.
        if (operation === 'create' ? !data.slug : !(data.slug ?? originalDoc?.slug)) {
          const doc = { ...originalDoc, ...data }
          if (doc.code) data.slug = await freeSlug(req, 'intakes', doc.code)
          else if (doc.name && doc.startsAt)
            data.slug = await freeSlug(req, 'intakes', `${doc.name} ${formatDate(doc.startsAt)}`)
        }
        return data
      },
    ],
    beforeChange: [
      saveLines('bookingPolicies', 'policy'),
    ],
    afterChange: [
      async ({ data, doc, req }) => {
        if (data?.attendanceMarks && typeof data.attendanceMarks === 'object')
          await saveMarks(req, doc, data.attendanceMarks)
        return doc
      },
    ],
    afterRead: [
      async ({ context, doc, req }) => {
        if (doc.id == null) return doc
        // A list counts the places of all its classes at once.
        const counted = context.places as Map<string, number> | undefined
        doc.seatsTaken = counted ? counted.get(String(doc.id)) || 0 : await placesTaken(req, doc.id)
        // Only the fields that were asked for are here, and a guess would be worse than nothing.
        if ('startsAt' in doc && 'status' in doc)
          doc.state = doc.archivedAt ? 'closed' : intakeState(doc, doc.seatsTaken)
        return doc
      },
    ],
  },
  endpoints: [
    { path: '/:id/open', method: 'post', handler: actionEndpoint((req) => setOpen(req, true)) },
    { path: '/:id/close', method: 'post', handler: actionEndpoint((req) => setOpen(req, false)) },
    { path: '/:id/copy', method: 'post', handler: actionEndpoint(copyIntake) },
    {
      path: '/:id/class-list',
      method: 'get',
      handler: actionEndpoint((req) => classList(req, id(req))),
    },
    {
      path: '/:id/issue-certificates',
      method: 'post',
      handler: actionEndpoint((req, body) => issueForClass(req, id(req), body)),
    },
  ],
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Dates and places',
          fields: [
            card('Class', [
              {
                name: 'courses',
                type: 'relationship',
                relationTo: 'courses',
                hasMany: true,
                maxRows: 1,
                label: 'Course',
                filterOptions: { archivedAt: { exists: false } },
                admin: {
                  allowCreate: false,
                  description: 'Start typing a course name',
                  className: 'kv-needed kv-one',
                },
                validate: (value: any) => Boolean(value?.length) || 'Choose a course',
              },
              row(
                { name: 'code', type: 'text', label: 'Class code', index: true },
                { name: 'venue', type: 'text', label: 'Venue' },
              ),
              {
                name: 'partnerLabel',
                type: 'text',
                label: 'Partner',
                admin: { description: 'Optional. For example, Run with Beam Auto.' },
              },
            ]),
            card('Dates', [
              row(
                {
                  name: 'startsAt',
                  type: 'date',
                  label: 'Starts',
                  required: true,
                  index: true,
                  admin: { ...day, description: 'Day first, for example 4 Jan 2027' },
                  ...needed('Enter the first day'),
                },
                {
                  name: 'endsAt',
                  type: 'date',
                  label: 'Ends',
                  admin: { ...day, className: 'kv-needed' },
                  ...also(allowed('endsAt')),
                },
                {
                  name: 'registrationDeadline',
                  type: 'date',
                  label: 'Last day to apply',
                  admin: { ...day, className: 'kv-needed' },
                  ...also(allowed('registrationDeadline')),
                },
                { name: 'hours', type: 'text', label: 'Daily hours' },
                { name: 'duration', type: 'text', label: 'Length' },
              ),
            ]),
            card('Fee and places', [
              {
                name: 'currency',
                type: 'select',
                label: 'Currency',
                defaultValue: 'KES',
                options: ['KES', 'USD'],
                admin: { components: { Field: choice } },
              },
              row(
                {
                  name: 'fee',
                  type: 'number',
                  label: 'Fee',
                  min: 0,
                  admin: { className: 'kv-needed', components: { Field: amountField } },
                  ...also(allowed('fee'), amount()),
                },
                {
                  name: 'seatLimit',
                  type: 'number',
                  label: 'Number of places',
                  min: 1,
                  admin: { className: 'kv-needed', components: { Field: amountField } },
                  ...also(allowed('seatLimit'), amount(undefined, { example: '12', min: 1 })),
                },
                {
                  name: 'seatsTaken',
                  type: 'number',
                  label: 'Places taken',
                  virtual: true,
                  admin: { components: { Field: '/components/admin/form/Amount#PlacesTaken' } },
                },
              ),
            ]),
          ],
        },
        {
          label: 'Class list',
          admin: { condition: (data) => Boolean(data?.status) && data?.status !== 'draft' },
          fields: [
            {
              name: 'attendanceMarks',
              type: 'json',
              virtual: true,
              label: 'Class list',
              admin: { components: { Field: '/components/admin/form/ClassList#ClassList' } },
            },
          ],
        },
        {
          label: 'Class page',
          fields: [
            card('What students read', [
              { name: 'overview', type: 'textarea', label: 'Overview', admin: { rows: 4 } },
              { name: 'audience', type: 'textarea', label: 'Who it is for', admin: { rows: 4 } },
              {
                name: 'requirements',
                type: 'textarea',
                label: 'What they need first',
                admin: { rows: 4 },
              },
              {
                name: 'heroImage',
                type: 'upload',
                relationTo: 'media',
                label: 'Photo',
                admin: { description: 'Leave empty to use the course photo.' },
              },
            ]),
          ],
        },
        {
          label: 'Daily plan and policies',
          fields: [
            card('Daily plan', [
              {
                name: 'dailyPlan',
                type: 'array',
                label: 'Days',
                labels: { singular: 'Day', plural: 'Days' },
                admin: { description: 'For example, Day 1: Site survey and camera types' },
                fields: [
                  row(
                    {
                      name: 'day',
                      type: 'text',
                      label: 'Day',
                      required: true,
                      ...needed('Write which day this is'),
                    },
                    { name: 'dateLabel', type: 'text', label: 'Date' },
                  ),
                  {
                    name: 'topic',
                    type: 'textarea',
                    label: 'Topic',
                    required: true,
                    ...needed('Write what happens that day'),
                  },
                ],
              },
            ]),
            card('What is included', [
              {
                name: 'included',
                type: 'array',
                label: 'Items',
                labels: { singular: 'Item', plural: 'Items' },
                fields: [
                  {
                    name: 'title',
                    type: 'text',
                    label: 'Item',
                    required: true,
                    ...needed('Write what is included'),
                  },
                  { name: 'description', type: 'textarea', label: 'More about it' },
                ],
              },
            ]),
            card('Booking policies', [
              lines(
                'bookingPolicies',
                'One policy per line',
                'policy',
                'Leave empty to use the ones on the policies page.',
              ),
            ]),
          ],
        },
      ],
    },
    {
      name: 'bookingPolicies',
      type: 'array',
      admin: { hidden: true },
      fields: [{ name: 'policy', type: 'textarea', required: true }],
    },
    {
      name: 'state',
      type: 'select',
      virtual: true,
      options: ['draft', 'open', 'closed', 'running', 'ended'],
      admin: { hidden: true },
    },
    // The name comes from the course, and the address from the class code or the first day.
    { name: 'name', type: 'text', required: true, admin: { hidden: true } },
    { name: 'slug', type: 'text', unique: true, index: true, admin: { hidden: true } },
    { name: 'category', type: 'text', index: true, admin: { hidden: true } },
    // Opened and closed with the buttons beside the form.
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: ['open', 'filling', 'full', 'closed', 'draft'],
      access: serverOnly,
      admin: { hidden: true },
    },
    {
      name: 'published',
      type: 'checkbox',
      defaultValue: true,
      access: serverOnly,
      admin: { hidden: true },
    },
  ],
}
