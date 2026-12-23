import { APIError, type CollectionConfig } from 'payload'
import { hasSection, isStaff, nobody } from '../access/roles'
import { emailSettings, sendSafe, staffEmails } from '../lib/email/send'
import { enquiryReceived, newEnquiry } from '../lib/email/templates'
import { card, choice, row, section } from '../lib/fields'
import { publicText, requireTrustedForm, validEmail } from '../lib/forms'
import { notify } from '../lib/notify'
import { ASKED, options } from '../lib/text'

// The sender's words stay as they were sent.
const sent = { access: { update: nobody }, admin: { readOnly: true } }
export const Enquiries: CollectionConfig = {
  slug: 'enquiries',
  labels: { singular: 'Enquiry', plural: 'Enquiries' },
  admin: { group: 'Admissions', useAsTitle: 'name' },
  access: {
    read: hasSection('enquiries'),
    create: ({ req }) => !isStaff(req.user) || hasSection('enquiries')({ req } as any),
    update: hasSection('enquiries'),
    delete: nobody,
  },
  hooks: {
    beforeValidate: [
      ({ data, operation, req }) => {
        if (operation !== 'create' || !data) return data
        requireTrustedForm(req)
        if (
          !validEmail(data.email) ||
          !publicText(data.name, 160) ||
          !publicText(data.message, 8000)
        )
          throw new APIError('Enter your name, valid email and message.', 400)
        data.name = publicText(data.name, 160)
        data.email = data.email.trim().toLowerCase()
        data.message = publicText(data.message, 8000)
        data.type = data.type in ASKED ? data.type : 'general'
        data.status = 'new'
        return data
      },
    ],
    afterChange: [
      async ({ doc, operation, req, context }) => {
        if (operation !== 'create' || context.skipEmail) return doc
        const settings = await emailSettings(req)
        const about = { collection: 'enquiries', id: doc.id }
        await sendSafe(req, doc.email, enquiryReceived(doc, settings), about, settings)
        await sendSafe(
          req,
          staffEmails(settings),
          newEnquiry(doc, settings),
          { ...about, to: 'staff', quiet: true },
          settings,
        )
        await notify(req, {
          kind: 'enquiry',
          section: 'enquiries',
          text: `${doc.name} ${ASKED[doc.type].did}`,
          detail: ASKED[doc.type].from,
          record: about,
        })
        return doc
      },
    ],
  },
  fields: [
    card('Who wrote', [
      row(
        { name: 'name', type: 'text', label: 'Name', required: true, ...sent },
        { name: 'organization', type: 'text', label: 'Organisation', ...sent },
      ),
      row(
        { name: 'email', type: 'email', label: 'Email', required: true, ...sent },
        { name: 'phone', type: 'text', label: 'Phone', ...sent },
      ),
    ]),
    card('What they need', [
      row(
        {
          name: 'type',
          type: 'select',
          label: 'Type',
          defaultValue: 'general',
          options: options('enquiryType'),
          ...sent,
        },
        { name: 'traineeCount', type: 'number', label: 'People to train', min: 1, ...sent },
      ),
      {
        name: 'topic',
        type: 'text',
        label: 'Topic',
        ...sent,
        admin: { readOnly: true, condition: (data) => Boolean(data?.topic) },
      },
      {
        name: 'message',
        type: 'textarea',
        label: 'Message',
        required: true,
        ...sent,
        admin: { readOnly: true, rows: 6 },
      },
      {
        name: 'status',
        type: 'select',
        label: 'Status',
        defaultValue: 'new',
        options: options('enquiry'),
        access: { update: section('enquiries') },
        admin: { components: { Field: choice } },
      },
      row(
        {
          name: 'siteLocation',
          type: 'text',
          label: 'Site location',
          ...sent,
          admin: { readOnly: true, condition: (data) => Boolean(data?.siteLocation) },
        },
        {
          name: 'servicesWanted',
          type: 'text',
          label: 'Services wanted',
          hasMany: true,
          ...sent,
          admin: { readOnly: true, condition: (data) => Boolean(data?.servicesWanted?.length) },
        },
      ),
    ]),
    {
      name: 'emailLog',
      type: 'json',
      admin: { hidden: true },
      access: { create: nobody, update: nobody },
    },
  ],
}
