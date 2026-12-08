import { requireTrustedForm, publicText } from '../lib/forms'
import { activeStudent } from '../access/roles'
import { APIError } from 'payload'
import { actionEndpoint, confirmApplication, sendInvite } from '../lib/admissions'
import type { CollectionConfig } from 'payload'
import { hasRole, ownRecordOrRole, isRole } from '../access/roles'

export const Students: CollectionConfig = {
  slug: 'students',
  admin: {
    listSearchableFields: ['fullName', 'email', 'studentNumber'],
    group: 'Students',
    useAsTitle: 'fullName',
    defaultColumns: ['fullName', 'email', 'status', 'updatedAt'],
  },
  access: {
    read: ownRecordOrRole('id', 'admin', 'registrar', 'finance'),
    create: hasRole('admin', 'registrar'),
    update: hasRole('admin', 'registrar'),
    delete: hasRole('admin'),
  },
  hooks: {
    beforeChange: [
      ({ data, originalDoc, req, context }) => {
        if (data.access) data.access = { ...originalDoc?.access, ...data.access }
        if (data.access && JSON.stringify(data.access) !== JSON.stringify(originalDoc?.access))
          data.accessLog = [
            ...(originalDoc?.accessLog || []),
            {
              changedBy: req.user?.id,
              changedAt: new Date().toISOString(),
              changes: { before: originalDoc?.access || null, after: data.access },
            },
          ]
        return data
      },
    ],
  },
  endpoints: [
    {path:'/profile',method:'post',handler:actionEndpoint(async(req,body)=>{
      requireTrustedForm(req);const student=await activeStudent(req);if(!student)throw new APIError('Portal access unavailable.',403)
      const fullName=publicText(body.fullName,160),phone=publicText(body.phone,40)
      if(!fullName)throw new APIError('Enter your full name.',400)
      const cms=req.payload as any
      await cms.update({collection:'students',id:student.id,data:{fullName,phone},req,overrideAccess:true})
      if(student.user)await cms.update({collection:'users',id:typeof student.user==='object'?student.user.id:student.user,data:{fullName,phone},req,overrideAccess:true})
      return {success:true,fullName,phone}
    })},
    {
      path: '/:id/invite',
      method: 'post',
      handler: actionEndpoint(async (req) => {
        if (!isRole(req.user, 'admin', 'registrar')) throw new Error('Not authorised')
        const doc = await req.payload.findByID({
          collection: 'students',
          id: String(req.routeParams?.id),
          overrideAccess: false,
          req,
        })
        await sendInvite(req, doc)
        return { success: true }
      }),
    },
    {
      path: '/:id/access',
      method: 'post',
      handler: actionEndpoint(async (req, body) => {
        if (!isRole(req.user, 'admin', 'registrar')) throw new Error('Not authorised')
        if (!['active', 'suspended'].includes(body.portalAccess))
          throw new Error('Invalid access state')
        const doc: any = await req.payload.findByID({
          collection: 'students',
          id: String(req.routeParams?.id),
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
  fields: [
    {
      name: 'actions',
      type: 'ui',
      admin: { components: { Field: '/components/admin/StudentActions#StudentActions' } },
    },
    { name: 'fullName', type: 'text', required: true, index: true },
    { name: 'email', type: 'email', required: true, unique: true, index: true },
    { name: 'phone', type: 'text' },
    {
      name: 'status',
      admin: { components: { Cell: '/components/admin/StatusCell#StatusCell' } },
      type: 'select',
      required: true,
      defaultValue: 'active',
      options: ['active', 'inactive', 'suspended', 'alumni'],
    },
    { name: 'studentNumber', type: 'text', unique: true, index: true },
    { name: 'organization', type: 'text' },
    { name: 'country', type: 'text' },
    { name: 'user', type: 'relationship', relationTo: 'users', admin: { readOnly: true } },
    { name: 'courses', type: 'relationship', relationTo: 'courses', hasMany: true },
    {
      name: 'notes',
      type: 'textarea',
      access: { read: ({ req }) => isRole(req.user, 'admin', 'registrar') },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Access',
          fields: [
            {
              name: 'access',
              type: 'group',
              fields: [
                {
                  name: 'portalAccess',
                  type: 'select',
                  defaultValue: 'none',
                  options: ['none', 'active', 'suspended'],
                },
                { name: 'accessExpiresAt', type: 'date' },
                { name: 'courses', type: 'relationship', relationTo: 'courses', hasMany: true },
                {
                  name: 'extraResources',
                  type: 'relationship',
                  relationTo: 'course-resources',
                  hasMany: true,
                },
                { name: 'canBookClasses', type: 'checkbox', defaultValue: true },
                { name: 'canDownloadCertificates', type: 'checkbox', defaultValue: true },
                { name: 'balanceDue', type: 'number', defaultValue: 0, min: 0 },
                {
                  name: 'accessNotes',
                  type: 'textarea',
                  access: { read: ({ req }) => isRole(req.user, 'admin', 'registrar') },
                },
              ],
            },
          ],
        },
      ],
    },
    {
      name: 'accessLog',
      type: 'array',
      admin: { readOnly: true },
      access: { read: ({ req }) => isRole(req.user, 'admin', 'registrar'), update: () => false },
      fields: [
        { name: 'changedBy', type: 'relationship', relationTo: 'users' },
        { name: 'changedAt', type: 'date' },
        { name: 'changes', type: 'json' },
      ],
    },
  ],
}
