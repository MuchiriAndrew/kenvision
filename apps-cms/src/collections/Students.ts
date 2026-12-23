import { APIError, type CollectionConfig, type Field, type FieldAccess } from 'payload'
import { activeStudent, can, hasSection, idOf, nobody, roleOf } from '../access/roles'
import { firstAccount, NO_ACCESS, sendInvite } from '../lib/admissions'
import { withContext } from '../lib/context'
import { actionEndpoint } from '../lib/endpoint'
import {
  also,
  amount,
  amountField,
  card,
  choice,
  day,
  email,
  needed,
  row,
  section,
  serverOnly,
} from '../lib/fields'
import { publicText, requireTrustedForm } from '../lib/forms'
import { options } from '../lib/text'

/** D6: staff who take payments or issue certificates can look a student up by name, and see no more than that. */
const details: FieldAccess = ({ req }) =>
  can(req.user, 'students') || roleOf(req.user) === 'student'
const namesOnly = (fields: Field[]): Field[] =>
  fields.map((field: any) => {
    if (field.type === 'tabs')
      return {
        ...field,
        tabs: field.tabs.map((tab: any) => ({ ...tab, fields: namesOnly(tab.fields) })),
      }
    if (['row', 'collapsible'].includes(field.type) || (field.type === 'group' && !field.name))
      return { ...field, fields: namesOnly(field.fields) }
    if (!field.name || field.type === 'ui' || field.name === 'fullName' || field.access?.read)
      return field
    return { ...field, access: { ...field.access, read: details } }
  })

/** One email opens one account, and never a staff member's. */
const emailFree = async (value: any, { id, previousValue, req }: any) => {
  const email = String(value).trim().toLowerCase()
  if (email === previousValue || req.context?.settling) return true
  const { docs } = await req.payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  })
  const owner = docs[0]
  if (!owner || (owner.role === 'student' && (!owner.student || String(idOf(owner.student)) === String(id))))
    return true
  return 'Another account already uses this email. Use a different one'
}

export const Students: CollectionConfig = {
  slug: 'students',
  labels: { singular: 'Student', plural: 'Students' },
  admin: { group: 'Training', useAsTitle: 'fullName' },
  access: {
    read: async ({ req }) => {
      if (can(req.user, 'students', 'payments', 'certificates')) return true
      const student = await activeStudent(req)
      return student ? { id: { equals: student.id } } : false
    },
    create: hasSection('students'),
    update: hasSection('students'),
    delete: nobody,
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (typeof data?.email === 'string') data.email = data.email.trim().toLowerCase()
        return data
      },
    ],
    beforeChange: [
      ({ data, originalDoc }) => {
        if (data.access) data.access = { ...originalDoc?.access, ...data.access }
        return data
      },
    ],
    afterChange: [
      // They sign in with this email, so a correction has to reach their account too.
      async ({ doc, previousDoc, req }) => {
        if (doc.user && previousDoc?.email && previousDoc.email !== doc.email)
          await (req.payload as any).update({
            collection: 'users',
            id: idOf(doc.user),
            data: { email: doc.email },
            depth: 0,
            overrideAccess: true,
            req: withContext(req, { history: false }),
          })
        return doc
      },
    ],
  },
  endpoints: [
    {
      path: '/profile',
      method: 'post',
      handler: actionEndpoint(async (req, body) => {
        requireTrustedForm(req)
        const student = await activeStudent(req)
        if (!student) throw new APIError('Portal access unavailable.', 403)
        const fullName = publicText(body.fullName, 160)
        const phone = publicText(body.phone, 40)
        if (!fullName) throw new APIError('Enter your full name.', 400)
        const cms = req.payload as any
        await cms.update({
          collection: 'students',
          id: student.id,
          data: { fullName, phone },
          req,
          overrideAccess: true,
        })
        if (student.user)
          await cms.update({
            collection: 'users',
            id: idOf(student.user),
            data: { fullName, phone },
            req,
            overrideAccess: true,
          })
        return { success: true, fullName, phone }
      }),
    },
    {
      path: '/:id/invite',
      method: 'post',
      handler: actionEndpoint(async (req) => {
        if (!can(req.user, 'students')) throw new APIError(NO_ACCESS, 403)
        const doc: any = await req.payload.findByID({
          collection: 'students',
          id: String(req.routeParams?.id),
          depth: 0,
          overrideAccess: false,
          req,
        })
        if (!doc.user) await firstAccount(req, doc)
        const { status } = await sendInvite(req, doc, undefined, {
          collection: 'students',
          id: doc.id,
        })
        return { success: true, emailFailed: status === 'failed' }
      }),
    },
    {
      // STU-1: the portal reads this on every request, so it works straight away.
      path: '/:id/access',
      method: 'post',
      handler: actionEndpoint(async (req, body) => {
        if (!can(req.user, 'students')) throw new APIError(NO_ACCESS, 403)
        if (!['active', 'suspended'].includes(body.portalAccess))
          throw new APIError('Invalid access state', 400)
        const doc: any = await req.payload.findByID({
          collection: 'students',
          id: String(req.routeParams?.id),
          depth: 0,
          overrideAccess: false,
          req,
        })
        await req.payload.update({
          collection: 'students',
          id: doc.id,
          data: { access: { ...doc.access, portalAccess: body.portalAccess } } as any,
          overrideAccess: false,
          req,
        })
        return { success: true }
      }),
    },
  ],
  fields: namesOnly([
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Details',
          fields: [
            card('Student', [
              row(
                {
                  name: 'fullName',
                  type: 'text',
                  label: 'Full name',
                  required: true,
                  index: true,
                  ...needed('Add the student’s name'),
                },
                {
                  name: 'email',
                  type: 'email',
                  label: 'Email',
                  required: true,
                  unique: true,
                  index: true,
                  ...also(emailFree, email('Add their email')),
                },
              ),
              row(
                { name: 'phone', type: 'text', label: 'Phone' },
                {
                  name: 'studentNumber',
                  type: 'text',
                  label: 'Student number',
                  unique: true,
                  index: true,
                },
              ),
              row(
                { name: 'organization', type: 'text', label: 'Organisation' },
                { name: 'country', type: 'text', label: 'Country' },
              ),
              {
                name: 'status',
                type: 'select',
                label: 'Status',
                required: true,
                defaultValue: 'active',
                options: options('student'),
                admin: { components: { Field: choice } },
              },
              {
                name: 'notes',
                type: 'textarea',
                label: 'Notes',
                access: { read: section('students') },
                admin: { description: 'Only staff see this.', rows: 4 },
              },
            ]),
          ],
        },
        {
          label: 'Portal access',
          fields: [
            card('What they can do in the portal', [
              {
                name: 'access',
                type: 'group',
                label: false,
                admin: { hideGutter: true, className: 'kv-plain-group' },
                fields: [
                  {
                    name: 'portalAccess',
                    type: 'select',
                    label: 'Portal access',
                    defaultValue: 'none',
                    options: options('portal'),
                    admin: { components: { Field: choice } },
                  },
                  row(
                    { name: 'accessExpiresAt', type: 'date', label: 'Access ends on', admin: day },
                    {
                      name: 'balanceDue',
                      type: 'number',
                      label: 'Balance to pay',
                      defaultValue: 0,
                      min: 0,
                      admin: { components: { Field: amountField } },
                      ...amount(),
                    },
                  ),
                  {
                    name: 'canBookClasses',
                    type: 'checkbox',
                    label: 'Can book classes',
                    defaultValue: true,
                  },
                  {
                    name: 'canDownloadCertificates',
                    type: 'checkbox',
                    label: 'Can download certificates',
                    defaultValue: true,
                  },
                  {
                    name: 'courses',
                    type: 'relationship',
                    relationTo: 'courses',
                    hasMany: true,
                    label: 'Courses they can open',
                    admin: { allowCreate: false },
                  },
                  {
                    name: 'extraResources',
                    type: 'relationship',
                    relationTo: 'course-resources',
                    hasMany: true,
                    label: 'Extra resources',
                    admin: { allowCreate: false },
                  },
                  {
                    name: 'accessNotes',
                    type: 'textarea',
                    label: 'Access note',
                    access: { read: section('students') },
                    admin: { rows: 4 },
                  },
                ],
              },
            ]),
          ],
        },
      ],
    },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      access: serverOnly,
      admin: { hidden: true },
    },
    // Not used for access: `access.courses` is. Kept so nothing already stored is lost.
    {
      name: 'courses',
      type: 'relationship',
      relationTo: 'courses',
      hasMany: true,
      admin: { hidden: true },
    },
    // Changes made before the change history existed.
    {
      name: 'accessLog',
      type: 'array',
      admin: { hidden: true },
      access: { create: nobody, update: nobody, read: section('students') },
      fields: [
        { name: 'changedBy', type: 'relationship', relationTo: 'users' },
        { name: 'changedAt', type: 'date' },
        { name: 'changes', type: 'json' },
      ],
    },
  ]),
}
