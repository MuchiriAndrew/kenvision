import { APIError, ValidationError, type CollectionConfig } from 'payload'
import { activeStudent, can, hasSection, isStaff, isSuper, nobody } from '../access/roles'
import { confirmPlace } from '../lib/admissions'
import { withContext } from '../lib/context'
import { emailSettings, sendSafe, staffEmails } from '../lib/email/send'
import { applicationReceived, mpesaSubmitted, newApplication } from '../lib/email/templates'
import { actionEndpoint } from '../lib/endpoint'
import { also, amount, card, choice, day, email, needed, row, section, serverOnly } from '../lib/fields'
import { publicText, requireTrustedForm, safeApplication, validEmail } from '../lib/forms'
import { placesTaken, takesApplications } from '../lib/intakes'
import { notify } from '../lib/notify'
import { cleanCode, codeTaken, paymentNews, submitPayment } from '../lib/payments'
import { CASH_MESSAGE, options } from '../lib/text'

const DUPLICATE = 'Another payment already uses this code'
const paymentStatus = { create: section('payments'), update: section('payments') }

export const Applications: CollectionConfig = {
  slug: 'applications',
  labels: { singular: 'Application', plural: 'Applications' },
  admin: { group: 'Admissions', useAsTitle: 'applicantName' },
  access: {
    read: hasSection('applications'),
    create: () => true,
    update: hasSection('applications'),
    delete: nobody,
  },
  hooks: {
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (operation !== 'create' || !data) return data
        requireTrustedForm(req)
        const staff = can(req.user, 'applications')
        if (!staff && isStaff(req.user)) throw new APIError('Not allowed', 403)
        if (!staff) {
          if (
            !validEmail(data.email) ||
            !publicText(data.applicantName, 160) ||
            !publicText(data.phone, 40) ||
            !data.agreedToPolicies
          )
            throw new APIError(
              'Complete the required application details and accept the policies.',
              400,
            )
          const count = Number(data.traineeCount || 1)
          if (!Number.isInteger(count) || count < 1 || count > 100)
            throw new APIError('Invalid number of trainees.', 400)
          const intake: any = await req.payload.findByID({
            collection: 'intakes',
            id: data.intake,
            depth: 0,
            overrideAccess: true,
            req,
          })
          // INT-3: closed by its dates, its places or by staff.
          if (!takesApplications(intake, await placesTaken(req, intake.id), count))
            throw new APIError('This intake is not accepting applications.', 409)
          Object.assign(data, {
            status: 'new',
            paymentStatus: 'pending',
            paymentMethod: 'M-Pesa',
            mpesaCode: null,
            confirmedBy: null,
            confirmedAt: null,
            student: null,
            trainees: [],
            notes: null,
            emailLog: [],
            reference: null,
          })
          if (req.user?.role === 'student') {
            const student = await activeStudent(req)
            if (!student || !student.access?.canBookClasses)
              throw new APIError('Class booking is unavailable.', 403)
            data.student = student.id
            data.email = student.email
            data.applicantName = student.fullName
            data.phone = student.phone || data.phone
          }
          data.applicantName = publicText(data.applicantName, 160)
          data.phone = publicText(data.phone, 40)
        }
        if (typeof data.email === 'string') data.email = data.email.trim().toLowerCase()
        if (data.mpesaCode) data.mpesaCode = cleanCode(data.mpesaCode)
        data.reference ||=
          'KV-' +
          new Date().toISOString().slice(2, 7).replace('-', '') +
          '-' +
          crypto.randomUUID().slice(0, 8).toUpperCase()
        return data
      },
    ],
    beforeChange: [
      async ({ collection, context, data, originalDoc, req }) => {
        // APP-1: a place is only ever confirmed by the server's own checks.
        if (data.status === 'confirmed' && originalDoc?.status !== 'confirmed' && !context.settling)
          throw new ValidationError({
            collection: collection.slug,
            errors: [{ path: 'status', message: 'Use Confirm place to give them their place' }],
            req,
          })
        return data
      },
    ],
    afterChange: [
      async ({ context, doc, operation, previousDoc, req }) => {
        // A code typed by staff is a payment to check, the same as one sent from the website.
        if (
          can(req.user, 'applications') &&
          !context.settling &&
          doc.mpesaCode &&
          doc.mpesaCode !== previousDoc?.mpesaCode &&
          doc.paymentStatus !== 'paid' &&
          doc.status !== 'confirmed'
        ) {
          await submitPayment(req, doc, { code: doc.mpesaCode })
          return (req.payload as any).update({
            collection: 'applications',
            id: doc.id,
            data: { status: 'payment-submitted' },
            depth: 0,
            overrideAccess: true,
            req: withContext(req, { settling: true, skipEmail: true }),
          })
        }
        return doc
      },
      async ({ context, doc, operation, req }) => {
        if (operation !== 'create' || context.skipEmail) return doc
        const settings = await emailSettings(req)
        const intake: any =
          typeof doc.intake === 'object'
            ? doc.intake
            : await req.payload.findByID({
                collection: 'intakes',
                id: doc.intake,
                depth: 0,
                overrideAccess: true,
                req,
              })
        await sendSafe(
          req,
          doc.email,
          applicationReceived(doc, intake, settings),
          { collection: 'applications', id: doc.id },
          settings,
        )
        // Staff who typed it in already know about it.
        if (isStaff(req.user)) return doc
        await sendSafe(req, staffEmails(settings), newApplication(doc, intake, settings), undefined, settings)
        await notify(req, {
          kind: 'application',
          section: 'applications',
          text: `${doc.applicantName} applied for a class`,
          detail: intake.name,
          record: { collection: 'applications', id: doc.id },
        })
        return doc
      },
    ],
  },
  endpoints: [
    {
      path: '/mine',
      method: 'get',
      handler: async (req) => {
        const student = await activeStudent(req)
        if (!student) return Response.json({ error: 'Portal access unavailable.' }, { status: 403 })
        const result = await req.payload.find({
          collection: 'applications',
          where: { student: { equals: student.id } },
          depth: 1,
          limit: 100,
          sort: '-createdAt',
          overrideAccess: true,
          req,
        })
        return Response.json({
          docs: result.docs.map((doc: any) => ({
            reference: doc.reference,
            status: doc.status,
            intake: doc.intake,
            paymentStatus: doc.paymentStatus,
            mpesaCode: doc.mpesaCode,
            createdAt: doc.createdAt,
          })),
        })
      },
    },
    {
      path: '/lookup',
      method: 'post',
      handler: actionEndpoint(async (req, body) => {
        requireTrustedForm(req)
        if (!validEmail(body.email) || !publicText(body.reference, 100))
          throw new APIError('Application not found.', 404)
        const result = await req.payload.find({
          collection: 'applications',
          where: {
            and: [
              { reference: { equals: body.reference.trim() } },
              { email: { equals: body.email.trim().toLowerCase() } },
            ],
          },
          depth: 1,
          limit: 1,
          overrideAccess: true,
          req,
        })
        if (!result.docs[0]) throw new APIError('Application not found.', 404)
        return safeApplication(result.docs[0], await emailSettings(req))
      }),
    },
    {
      path: '/:reference/mpesa',
      method: 'post',
      handler: actionEndpoint(async (req, body) => {
        requireTrustedForm(req)
        if (!validEmail(body.email) || !publicText(req.routeParams?.reference, 100))
          throw new APIError('Application not found.', 404)
        const code = publicText(body.mpesaCode, 40).toUpperCase()
        if (!/^[A-Z0-9]{6,20}$/.test(code))
          throw new APIError('Enter a valid M-Pesa confirmation code.', 400)
        const result = await req.payload.find({
          collection: 'applications',
          where: {
            and: [
              { reference: { equals: String(req.routeParams?.reference) } },
              { email: { equals: body.email.trim().toLowerCase() } },
            ],
          },
          limit: 1,
          depth: 0,
          overrideAccess: true,
          req,
        })
        const application: any = result.docs[0]
        if (!application) throw new APIError('Application not found.', 404)
        if (
          !['new', 'reviewing', 'awaiting-payment', 'payment-submitted'].includes(application.status) ||
          application.paymentStatus === 'paid'
        )
          throw new APIError('This application is no longer awaiting payment.', 409)
        if (application.mpesaCode === code && application.status === 'payment-submitted')
          return { success: true, reference: application.reference, status: application.status }
        if (await codeTaken(req, code))
          throw new APIError(
            'This M-Pesa code has already been used. Check it and send it again.',
            409,
          )
        // D1: the payment waits to be checked from the moment the student sends the code.
        const payment = await submitPayment(req, application, { code })
        const doc = await (req.payload as any).update({
          collection: 'applications',
          id: application.id,
          data: {
            mpesaCode: code,
            mpesaSubmittedAt: new Date().toISOString(),
            status: 'payment-submitted',
          },
          overrideAccess: true,
          req: withContext(req, { settling: true }),
        })
        await paymentNews(req, payment)
        const settings = await emailSettings(req)
        await sendSafe(
          req,
          staffEmails(settings),
          mpesaSubmitted(doc, settings, payment.id),
          { collection: 'applications', id: doc.id, to: 'staff' },
          settings,
        )
        return { success: true, reference: doc.reference, status: doc.status }
      }),
    },
    {
      path: '/:id/confirm-place',
      method: 'post',
      handler: actionEndpoint((req) => confirmPlace(req, String(req.routeParams?.id))),
    },
  ],
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Applicant',
          fields: [
            card('Contact person', [
              row(
                {
                  name: 'applicantName',
                  type: 'text',
                  label: 'Full name',
                  required: true,
                  ...needed('Add the person’s name'),
                },
                {
                  name: 'phone',
                  type: 'text',
                  label: 'Phone',
                  required: true,
                  ...needed('Add their phone number'),
                },
              ),
              row(
                {
                  name: 'email',
                  type: 'email',
                  label: 'Email',
                  required: true,
                  index: true,
                  ...email('Add their email'),
                },
                { name: 'country', type: 'text', label: 'Country' },
              ),
              {
                name: 'organization',
                type: 'text',
                label: 'Organisation',
                admin: { description: 'If a company is paying' },
              },
              { name: 'referralSource', type: 'text', label: 'How they heard about Kenvision' },
            ]),
            card('People attending', [
              {
                name: 'traineeCount',
                type: 'number',
                label: 'Number of people',
                min: 1,
                defaultValue: 1,
                ...amount(undefined, { example: '1', min: 1 }),
              },
              {
                name: 'trainees',
                type: 'array',
                label: 'People',
                labels: { singular: 'Person', plural: 'People' },
                admin: {
                  description:
                    'Name, email and phone. Leave empty if it is only the contact person.',
                },
                fields: [
                  {
                    name: 'fullName',
                    type: 'text',
                    label: 'Full name',
                    required: true,
                    ...needed('Add the person’s name'),
                  },
                  row(
                    {
                      name: 'email',
                      type: 'email',
                      label: 'Email',
                      required: true,
                      ...email('Add their email'),
                    },
                    { name: 'phone', type: 'text', label: 'Phone' },
                  ),
                ],
              },
            ]),
          ],
        },
        {
          label: 'Class and payment',
          fields: [
            card('Class', [
              {
                name: 'intake',
                type: 'relationship',
                relationTo: 'intakes',
                label: 'Intake',
                required: true,
                index: true,
                filterOptions: { archivedAt: { exists: false } },
                admin: { allowCreate: false },
                ...needed('Choose a class'),
              },
              {
                name: 'agreedToPolicies',
                type: 'checkbox',
                label: 'Agreed to the booking policies',
                required: true,
                defaultValue: false,
                validate: () => true,
              },
            ]),
            card('Payment', [
              {
                name: 'paymentMethod',
                type: 'select',
                label: 'How they will pay',
                options: ['M-Pesa', 'PayPal or card', 'Bank transfer', 'Cash at the office'],
                admin: { components: { Field: choice } },
              },
              {
                name: 'mpesaCode',
                type: 'text',
                label: 'M-Pesa code',
                index: true,
                access: { create: section('applications'), update: section('applications') },
                ...also(async (value, { previousValue, req }) => {
                  const code = value && cleanCode(value)
                  if (!code || code === previousValue || req.context?.settling) return true
                  return (await codeTaken(req, code)) ? DUPLICATE : true
                }),
              },
              {
                name: 'paymentStatus',
                type: 'select',
                label: 'Payment',
                defaultValue: 'pending',
                options: options('applicationPayment'),
                access: paymentStatus,
                // PAY-2: a finance user cannot accept cash here instead of in Payments.
                ...also((value, { data, previousValue, req }) =>
                  value === 'paid' &&
                  previousValue !== 'paid' &&
                  data.paymentMethod === 'Cash at the office' &&
                  isStaff(req.user) &&
                  !isSuper(req.user) &&
                  !req.context?.settling
                    ? CASH_MESSAGE
                    : true,
                ),
                admin: { components: { Field: choice } },
              },
            ]),
            {
              name: 'onlinePayments',
              type: 'ui',
              admin: { components: { Field: '/components/admin/form/OnlinePayments#OnlinePayments' } },
            },
          ],
        },
        {
          label: 'Progress',
          fields: [
            card('Progress', [
              {
                name: 'status',
                type: 'select',
                label: 'Status',
                defaultValue: 'new',
                options: options(
                  'application',
                  'new',
                  'reviewing',
                  'awaiting-payment',
                  'payment-submitted',
                  'confirmed',
                  'rejected',
                  'cancelled',
                ),
                access: { create: section('applications'), update: section('applications') },
                admin: { components: { Field: { path: choice, clientProps: { fixed: ['confirmed'] } } } },
              },
              {
                name: 'notes',
                type: 'textarea',
                label: 'Notes',
                access: { read: section('applications'), update: section('applications') },
                admin: { description: 'Only staff see this.', rows: 4 },
              },
              row(
                {
                  name: 'reference',
                  type: 'text',
                  label: 'Booking number',
                  unique: true,
                  index: true,
                  admin: { readOnly: true },
                },
                {
                  name: 'student',
                  type: 'relationship',
                  relationTo: 'students',
                  label: 'Student record',
                  access: serverOnly,
                  admin: { readOnly: true, condition: (data) => Boolean(data?.student) },
                },
              ),
            ]),
          ],
        },
      ],
    },
    { name: 'mpesaSubmittedAt', type: 'date', access: serverOnly, admin: { ...day, hidden: true } },
    {
      name: 'confirmedBy',
      type: 'relationship',
      relationTo: 'users',
      access: serverOnly,
      admin: { hidden: true },
    },
    { name: 'confirmedAt', type: 'date', access: serverOnly, admin: { hidden: true } },
    { name: 'emailLog', type: 'json', access: serverOnly, admin: { hidden: true } },
    { name: 'tumizi', type: 'json', access: serverOnly, admin: { hidden: true } },
  ],
}
