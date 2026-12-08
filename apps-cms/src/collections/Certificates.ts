import { emailSettings, sendSafe } from '../lib/email/send'
import { certificateIssued } from '../lib/email/templates'
import { actionEndpoint, confirmApplication, sendInvite } from '../lib/admissions'
import type { CollectionConfig } from 'payload'
import { hasRole, ownRecordOrRole, isRole } from '../access/roles'

export const Certificates: CollectionConfig = {
  slug: 'certificates',
  admin: {
    group: 'Students',
    useAsTitle: 'code',
    defaultColumns: ['code', 'student', 'course', 'issuedAt'],
  },
  access: {
    read: ownRecordOrRole('student', 'admin', 'registrar', 'registrar'),
    create: hasRole('admin', 'registrar'),
    update: hasRole('admin', 'registrar'),
    delete: hasRole('admin'),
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
      path: '/:id/issue',
      method: 'post',
      handler: actionEndpoint(async (req) => {
        if (!isRole(req.user, 'admin', 'registrar')) throw new Error('Not authorised')
        const cms = req.payload as any
        const doc = await cms.findByID({
          collection: 'certificates',
          id: String(req.routeParams?.id),
          depth: 1,
          req,
          overrideAccess: false,
        })
        if (!doc.certificateFile) throw new Error('Attach the certificate PDF before issuing')
        const code = doc.code || 'KVT-' + crypto.randomUUID().slice(0, 12).toUpperCase()
        await cms.update({
          collection: 'certificates',
          id: doc.id,
          data: { code, status: 'valid', issuedAt: new Date().toISOString() },
          req,
          overrideAccess: false,
        })
        const settings=await emailSettings(req)
        await sendSafe(req,doc.student.email,certificateIssued({...doc,code},settings),{collection:'certificates',id:doc.id},settings)
        return { success: true, code }
      }),
    },
  ],
  fields: [
    {name:'emailLog',type:'json',admin:{readOnly:true},access:{read:({req})=>isRole(req.user,'admin','registrar'),create:()=>false,update:()=>false}},
    {
      name: 'verificationUrl',
      type: 'text',
      virtual: true,
      hooks: {
        afterRead: [
          ({ data }) =>
            `${process.env.SITE_URL || 'http://localhost:3000'}/verify?code=${encodeURIComponent(data?.code || '')}`,
        ],
      },
    },
    {
      name: 'actions',
      type: 'ui',
      admin: { components: { Field: '/components/admin/CertificateActions#CertificateActions' } },
    },
    {
      name: 'code',
      type: 'text',
      required: true,
      defaultValue: () => 'KVT-' + crypto.randomUUID().slice(0, 12).toUpperCase(),
      unique: true,
      index: true,
    },
    { name: 'student', type: 'relationship', relationTo: 'students', required: true },
    { name: 'course', type: 'relationship', relationTo: 'courses', required: true },
    {
      name: 'issuedAt',
      type: 'date',
      required: true,
      defaultValue: () => new Date().toISOString(),
    },
    { name: 'certificateFile', type: 'upload', relationTo: 'files' },
    {
      name: 'status',
      admin: { components: { Cell: '/components/admin/StatusCell#StatusCell' } },
      type: 'select',
      defaultValue: 'valid',
      options: ['valid', 'revoked'],
    },
  ],
}
