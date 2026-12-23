import { randomUUID } from 'node:crypto'
import { APIError, type CollectionConfig, type FieldAccess } from 'payload'
import {
  can,
  hasSection,
  idOf,
  isStaff,
  isSuper,
  nobody,
  ownRecordOrSection,
} from '../access/roles'
import { actionEndpoint } from '../lib/endpoint'
import { claimFile } from '../lib/files'
import {
  also,
  amount,
  amountField,
  card,
  choice,
  day,
  needed,
  row,
  section,
  serverOnly,
} from '../lib/fields'
import {
  CASH_MESSAGE,
  cleanCode,
  codeTaken,
  confirmPayment,
  matchingApplication,
  rejectPayment,
  reopenPayment,
  resendRejection,
} from '../lib/payments'
import { options } from '../lib/text'

const id = (req: any) => String(req.routeParams?.id)
// Once a payment is decided, the facts it was decided on stay as they were.
const whilePending: FieldAccess = ({ doc, req }) =>
  can(req.user, 'payments') && (!doc?.status || doc.status === 'pending')
const facts = { create: section('payments'), update: whilePending }

export const Payments: CollectionConfig = {
  slug: 'payments',
  labels: { singular: 'Payment', plural: 'Payments' },
  admin: { group: 'Admissions', useAsTitle: 'payerName' },
  access: {
    read: ownRecordOrSection('student', 'payments'),
    create: hasSection('payments'),
    update: hasSection('payments'),
    // PAY-8 and BIN-3.
    delete: nobody,
  },
  indexes: [{ fields: ['status', 'mpesaCode'] }],
  hooks: {
    beforeValidate: [
      ({ data, operation }) => {
        if (!data) return data
        if (operation === 'create')
          data.reference ||= `KVP-${randomUUID().slice(0, 8).toUpperCase()}`
        if (typeof data.mpesaCode === 'string') data.mpesaCode = cleanCode(data.mpesaCode)
        return data
      },
    ],
    beforeChange: [
      async ({ context, data, operation, originalDoc, req }) => {
        const doc = { ...originalDoc, ...data }
        // PAY-2: nobody else may record cash, or turn a payment into cash.
        if (
          isStaff(req.user) &&
          !isSuper(req.user) &&
          doc.method === 'Cash' &&
          (operation === 'create' || originalDoc?.method !== 'Cash')
        )
          throw new APIError(CASH_MESSAGE, 403)
        const student = idOf(doc.student)
        if (student && student !== idOf(originalDoc?.student)) {
          const person: any = await req.payload.findByID({
            collection: 'students',
            id: student,
            depth: 0,
            overrideAccess: true,
            req,
          })
          data.payerName = person.fullName
        }
        // Join it to the booking it pays for, so confirming or rejecting moves that booking too.
        if (!doc.application && !context.settling)
          data.application = idOf(await matchingApplication(req, student, doc.intake)) ?? null
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        const file = idOf(doc.receiptFile)
        if (file && file !== idOf(previousDoc?.receiptFile))
          await claimFile(req, file, 'receipt')
        return doc
      },
    ],
  },
  endpoints: [
    {
      path: '/:id/confirm',
      method: 'post',
      handler: actionEndpoint((req) => confirmPayment(req, id(req))),
    },
    {
      path: '/:id/reject',
      method: 'post',
      handler: actionEndpoint((req, body) => rejectPayment(req, id(req), body)),
    },
    {
      path: '/:id/reopen',
      method: 'post',
      handler: actionEndpoint((req) => reopenPayment(req, id(req))),
    },
    {
      path: '/:id/resend-rejection',
      method: 'post',
      handler: actionEndpoint((req) => resendRejection(req, id(req))),
    },
  ],
  fields: [
    card('Who is paying', [
      row(
        {
          name: 'student',
          type: 'relationship',
          relationTo: 'students',
          label: 'Student',
          index: true,
          filterOptions: { archivedAt: { exists: false } },
          access: facts,
          admin: {
            allowCreate: false,
            allowEdit: false,
            description: 'Start typing a name',
            className: 'kv-needed',
            // The student record is made when the place is confirmed. Until then the application has the name.
            condition: (data) => !data?.application || Boolean(data?.student),
          },
          validate: (value: unknown, { data }: any) =>
            Boolean(value || data?.application) || 'Add the student’s name',
        },
        {
          name: 'payerName',
          type: 'text',
          label: 'Student',
          index: true,
          access: serverOnly,
          admin: {
            readOnly: true,
            condition: (data) => Boolean(data?.application) && !data?.student,
          },
        },
        {
          name: 'intake',
          type: 'relationship',
          relationTo: 'intakes',
          label: 'Intake',
          filterOptions: { archivedAt: { exists: false } },
          access: facts,
          admin: {
            allowCreate: false,
            allowEdit: false,
            description: 'Fills in the fee and currency for you',
            className: 'kv-needed',
          },
          ...needed('Choose the class they are paying for'),
        },
      ),
      {
        name: 'fillFee',
        type: 'ui',
        admin: { components: { Field: '/components/admin/form/FillFee#FillFee' } },
      },
    ]),
    card('Payment', [
      {
        name: 'method',
        type: 'select',
        label: 'How did they pay?',
        defaultValue: 'M-Pesa',
        options: ['M-Pesa', 'Bank transfer', 'Cash', 'Card', 'PayPal'],
        access: facts,
        admin: { components: { Field: { path: choice, clientProps: { superOnly: ['Cash'] } } } },
      },
      {
        name: 'currency',
        type: 'text',
        label: 'Currency',
        defaultValue: 'KES',
        access: facts,
        validate: (value: unknown) => ['KES', 'USD'].includes(String(value)) || 'Choose KES or USD',
        admin: {
          components: { Field: { path: choice, clientProps: { choices: ['KES', 'USD'] } } },
        },
      },
      row(
        {
          name: 'amount',
          type: 'number',
          label: 'Amount',
          required: true,
          min: 0,
          admin: { components: { Field: amountField } },
          access: facts,
          ...amount('Enter the amount'),
        },
        {
          name: 'paidAt',
          type: 'date',
          label: 'Date paid',
          access: facts,
          admin: { ...day, className: 'kv-needed' },
          ...needed('Enter the date they paid'),
        },
      ),
      {
        name: 'mpesaCode',
        type: 'text',
        label: 'M-Pesa code or bank reference',
        access: facts,
        admin: { description: 'Copy it from the payment message. Not needed for cash.' },
        ...also(async (value, { data, id, previousValue, req }) => {
          const code = value && cleanCode(value)
          if (!code || (id && code === previousValue) || ['rejected', 'failed'].includes(data.status))
            return true
          return (await codeTaken(req, code, id)) ? 'Another payment already uses this code' : true
        }),
      },
      {
        name: 'receiptFile',
        type: 'upload',
        relationTo: 'files',
        label: 'Receipt',
        access: { create: section('payments'), update: section('payments') },
        admin: { description: 'Optional. A photo or screenshot.' },
      },
      {
        name: 'notes',
        type: 'textarea',
        label: 'Notes',
        access: { read: section('payments') },
        admin: { description: 'Only staff see this.', rows: 4 },
      },
    ]),
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: options('payment'),
      access: serverOnly,
      admin: { hidden: true },
    },
    {
      name: 'reference',
      type: 'text',
      required: true,
      unique: true,
      access: serverOnly,
      admin: { hidden: true },
    },
    {
      name: 'application',
      type: 'relationship',
      relationTo: 'applications',
      index: true,
      access: serverOnly,
      admin: { hidden: true },
    },
    {
      name: 'confirmedBy',
      type: 'relationship',
      relationTo: 'users',
      access: serverOnly,
      admin: { hidden: true },
    },
    { name: 'confirmedAt', type: 'date', access: serverOnly, admin: { hidden: true } },
    { name: 'rejectionReason', type: 'text', access: serverOnly, admin: { hidden: true } },
    { name: 'rejectionMessage', type: 'textarea', access: serverOnly, admin: { hidden: true } },
    {
      name: 'rejectedBy',
      type: 'relationship',
      relationTo: 'users',
      access: serverOnly,
      admin: { hidden: true },
    },
    { name: 'rejectedAt', type: 'date', access: serverOnly, admin: { hidden: true } },
    { name: 'rejectionEmailFailed', type: 'checkbox', access: serverOnly, admin: { hidden: true } },
    // Receipts used to go in the public media. New ones are private files.
    {
      name: 'receipt',
      type: 'upload',
      relationTo: 'media',
      label: 'Receipt from before',
      access: serverOnly,
      admin: { readOnly: true, condition: (data) => Boolean(data?.receipt) },
    },
  ],
}
