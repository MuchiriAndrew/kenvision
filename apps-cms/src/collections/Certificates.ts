import { type CollectionConfig } from 'payload'
import { hasSection, idOf, nobody, ownRecordOrSection } from '../access/roles'
import { attachFile, emailCertificate, madeHere, newCode, verifyUrl } from '../lib/certificates'
import { withContext } from '../lib/context'
import { formatDate } from '../lib/dates'
import { actionEndpoint } from '../lib/endpoint'
import { card, choice, day, needed, row, section, serverOnly } from '../lib/fields'
import { claimFile } from '../lib/files'
import { options } from '../lib/text'

export const Certificates: CollectionConfig = {
  slug: 'certificates',
  labels: { singular: 'Certificate', plural: 'Certificates' },
  admin: { group: 'Training', useAsTitle: 'studentName' },
  access: {
    read: ownRecordOrSection('student', 'certificates'),
    create: hasSection('certificates'),
    update: hasSection('certificates'),
    // CLS-8 and BIN-3.
    delete: nobody,
  },
  hooks: {
    beforeValidate: [
      ({ data, operation }) => {
        if (data && operation === 'create' && !String(data.code || '').trim()) data.code = newCode()
        if (typeof data?.code === 'string') data.code = data.code.trim()
        return data
      },
    ],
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
      // Every certificate has a file to download. Staff can still choose their own instead.
      async ({ doc, previousDoc, req }) => {
        const [chosen, before] = [idOf(doc.certificateFile), idOf(previousDoc?.certificateFile)]
        if (chosen && chosen !== before) {
          await claimFile(req, chosen, 'certificate')
          return doc
        }
        // The name, course and date are printed on the file, so a correction needs a new one.
        const corrected =
          idOf(doc.student) !== idOf(previousDoc?.student) ||
          idOf(doc.course) !== idOf(previousDoc?.course) ||
          formatDate(doc.issuedAt) !== formatDate(previousDoc?.issuedAt)
        if (chosen && !(corrected && (await madeHere(req, chosen, doc.code)))) return doc
        const file = await attachFile(req, { ...doc, certificateFile: null })
        await (req.payload as any).update({
          collection: 'certificates',
          id: doc.id,
          data: { certificateFile: file },
          depth: 0,
          overrideAccess: true,
          req: withContext(req, { history: false }),
        })
        return { ...doc, certificateFile: file }
      },
    ],
  },
  endpoints: [
    {
      path: '/verify',
      method: 'get',
      handler: async (req) => {
        const code = String(req.query.code || '').trim()
        if (!code || code.length > 100)
          return Response.json({ status: 'not-found' }, { status: 404 })
        const result = await req.payload.find({
          collection: 'certificates',
          where: { code: { equals: code } },
          depth: 1,
          limit: 1,
          overrideAccess: true,
        })
        const doc: any = result.docs[0]
        return doc
          ? Response.json({
              status: doc.status,
              name: doc.student?.fullName,
              course: doc.course?.title,
              issuedAt: doc.issuedAt,
            })
          : Response.json({ status: 'not-found' }, { status: 404 })
      },
    },
    {
      path: '/:id/email',
      method: 'post',
      handler: actionEndpoint((req) => emailCertificate(req, String(req.routeParams?.id))),
    },
  ],
  fields: [
    card('Certificate', [
      row(
        {
          name: 'student',
          type: 'relationship',
          relationTo: 'students',
          label: 'Student',
          required: true,
          index: true,
          filterOptions: { archivedAt: { exists: false } },
          admin: { allowCreate: false, allowEdit: false },
          ...needed('Add the student’s name'),
        },
        {
          name: 'course',
          type: 'relationship',
          relationTo: 'courses',
          label: 'Course',
          required: true,
          admin: { allowCreate: false, allowEdit: false },
          ...needed('Choose a course'),
        },
      ),
      row(
        {
          name: 'issuedAt',
          type: 'date',
          label: 'Date issued',
          required: true,
          defaultValue: () => new Date().toISOString(),
          admin: day,
          ...needed('Enter the date it was issued'),
        },
        {
          name: 'code',
          type: 'text',
          label: 'Certificate code',
          required: true,
          unique: true,
          index: true,
          defaultValue: () => newCode(),
          // The code is printed on the file and checked on the website, so it never changes.
          access: { create: section('certificates'), update: nobody },
          admin: { description: 'Printed under the QR code' },
          ...needed('Enter the certificate code'),
        },
      ),
      {
        name: 'certificateFile',
        type: 'upload',
        relationTo: 'files',
        label: 'Certificate file',
        admin: { description: 'Made for you when you save. Choose a file only to use your own.' },
      },
      {
        name: 'status',
        type: 'select',
        label: 'Status',
        defaultValue: 'valid',
        options: options('certificate'),
        admin: {
          components: { Field: choice },
          description: 'A cancelled certificate fails the check on the website.',
        },
      },
    ]),
    {
      name: 'intake',
      type: 'relationship',
      relationTo: 'intakes',
      index: true,
      access: serverOnly,
      admin: { hidden: true },
    },
    { name: 'studentName', type: 'text', index: true, access: serverOnly, admin: { hidden: true } },
    {
      name: 'verificationUrl',
      type: 'text',
      virtual: true,
      admin: { hidden: true },
      hooks: { afterRead: [({ data }) => verifyUrl(data?.code || '')] },
    },
    {
      name: 'emailLog',
      type: 'json',
      admin: { hidden: true },
      access: { ...serverOnly, read: section('certificates') },
    },
  ],
}
