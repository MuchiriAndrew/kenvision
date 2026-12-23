import type { CollectionConfig } from 'payload'
import { hasSection, idOf, nobody, ownRecordOrSection } from '../access/roles'
import { noteIfFull } from '../lib/admissions'
import { also, card, choice, needed, row, serverOnly } from '../lib/fields'
import { HOLDS_PLACE, placesTaken } from '../lib/intakes'
import { options } from '../lib/text'

/** Two enrolments for one person would use up two places. */
const onePlace = async ({ id, req }: any, student: unknown, intake: unknown) => {
  if (!student || !intake) return true
  const { totalDocs } = await req.payload.count({
    collection: 'enrollments',
    where: {
      and: [
        { student: { equals: idOf(student) } },
        { intake: { equals: idOf(intake) } },
        ...(id ? [{ id: { not_equals: id } }] : []),
      ],
    },
    overrideAccess: true,
    req,
  })
  return !totalDocs || 'This student is already enrolled in this class. Open that enrolment instead'
}

export const Enrollments: CollectionConfig = {
  slug: 'enrollments',
  labels: { singular: 'Enrolment', plural: 'Enrolments' },
  admin: { group: 'Training', useAsTitle: 'studentName' },
  access: {
    read: ownRecordOrSection('student', 'students'),
    create: hasSection('students'),
    update: hasSection('students'),
    delete: nobody,
  },
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, req }) => {
        const student = idOf(data.student)
        if (student && (student !== idOf(originalDoc?.student) || !originalDoc?.studentName)) {
          const person: any = await req.payload.findByID({
            collection: 'students',
            id: student,
            depth: 0,
            overrideAccess: true,
            req,
          })
          data.studentName = person.fullName
        }
        return data
      },
    ],
    afterChange: [
      async ({ context, doc, previousDoc, req }) => {
        // Bookings made through a payment look after this themselves.
        if (context.settling || !HOLDS_PLACE.includes(doc.status) || HOLDS_PLACE.includes(previousDoc?.status))
          return doc
        const intake: any = await req.payload.findByID({
          collection: 'intakes',
          id: idOf(doc.intake)!,
          depth: 0,
          overrideAccess: true,
          req,
        })
        await noteIfFull(req, intake, (await placesTaken(req, intake.id)) - 1)
        return doc
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Place',
          fields: [
            card('Place in class', [
              row(
                {
                  name: 'student',
                  type: 'relationship',
                  relationTo: 'students',
                  label: 'Student',
                  required: true,
                  index: true,
                  filterOptions: { archivedAt: { exists: false } },
                  admin: { allowCreate: false },
                  ...also(
                    async (value, args) =>
                      !args.id || String(idOf(args.previousValue)) === String(idOf(value))
                        ? true
                        : onePlace(args, value, args.data.intake),
                    needed('Add the student’s name'),
                  ),
                },
                {
                  name: 'intake',
                  type: 'relationship',
                  relationTo: 'intakes',
                  label: 'Intake',
                  required: true,
                  index: true,
                  filterOptions: { archivedAt: { exists: false } },
                  admin: { allowCreate: false },
                  ...also(
                    async (value, args) =>
                      args.id && String(idOf(args.previousValue)) === String(idOf(value))
                        ? true
                        : onePlace(args, args.data.student, value),
                    needed('Choose a class'),
                  ),
                },
              ),
              {
                name: 'source',
                type: 'select',
                label: 'Came from',
                defaultValue: 'staff',
                options: options('enrolmentSource'),
                admin: { readOnly: true },
              },
              {
                name: 'status',
                type: 'select',
                label: 'Status',
                defaultValue: 'confirmed',
                options: options('enrolment'),
                admin: { components: { Field: choice } },
              },
            ]),
          ],
        },
        {
          label: 'Joining details',
          fields: [
            card('What the student sees', [
              row(
                { name: 'trainer', type: 'text', label: 'Trainer' },
                {
                  name: 'attendance',
                  type: 'number',
                  label: 'Attendance, %',
                  min: 0,
                  max: 100,
                  admin: {
                    description: 'Worked out from the class list once days are marked.',
                  },
                },
              ),
              {
                name: 'joiningInstructions',
                type: 'textarea',
                label: 'Joining instructions',
                admin: { rows: 4 },
              },
              { name: 'whatToBring', type: 'textarea', label: 'What to bring', admin: { rows: 4 } },
            ]),
          ],
        },
      ],
    },
    { name: 'studentName', type: 'text', index: true, access: serverOnly, admin: { hidden: true } },
    {
      name: 'application',
      type: 'relationship',
      relationTo: 'applications',
      access: serverOnly,
      admin: { hidden: true },
    },
  ],
}
