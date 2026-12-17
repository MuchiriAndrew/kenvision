import { APIError } from 'payload'
import { activeStudent } from '../access/roles'
import { requireTrustedForm, publicText, validEmail, safeApplication } from '../lib/forms'
import { emailSettings, sendSafe, staffEmails } from '../lib/email/send'
import { applicationReceived, newApplication, mpesaSubmitted, paymentRejected } from '../lib/email/templates'
import { actionEndpoint, confirmApplication, sendInvite } from '../lib/admissions'
import type { CollectionConfig } from 'payload'
import { hasRole, isRole } from '../access/roles'

export const Applications: CollectionConfig = {
  slug: 'applications',
  admin: {
    listSearchableFields: ['applicantName', 'email', 'reference', 'mpesaCode'],
    group: 'Admissions',
    useAsTitle: 'applicantName',
    defaultColumns: ['applicantName', 'email', 'intake', 'status', 'createdAt'],
  },
  access: {
    read: hasRole('admin', 'registrar', 'finance', 'registrar'),
    create: () => true,
    update: hasRole('admin', 'registrar', 'finance'),
    delete: hasRole('admin'),
  },
  hooks: {
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (operation === 'create' && data) {
          requireTrustedForm(req)
          if(!validEmail(data.email)||!publicText(data.applicantName,160)||!publicText(data.phone,40)||!data.agreedToPolicies) throw new APIError('Complete the required application details and accept the policies.',400)
          const staff=isRole(req.user,'admin','registrar','finance')
          const intake:any=await req.payload.findByID({collection:'intakes',id:data.intake,depth:0,overrideAccess:true,req})
          if(!staff && (!intake.published||!['open','filling'].includes(intake.status)||(intake.registrationDeadline&&new Date(intake.registrationDeadline).getTime()<Date.now()))) throw new APIError('This intake is not accepting applications.',409)
          if(!staff) { data.status='awaiting-payment';data.paymentStatus='pending';data.mpesaCode=null;data.confirmedBy=null;data.confirmedAt=null;data.student=null;data.trainees=[];data.notes=null;data.emailLog=[] }
          if(req.user?.role==='student') {const student=await activeStudent(req);if(!student||!student.access?.canBookClasses)throw new APIError('Class booking is unavailable.',403);data.student=student.id;data.email=student.email;data.applicantName=student.fullName;data.phone=student.phone||data.phone}
          if(!staff)data.reference=null
          data.paymentMethod='M-Pesa'; data.applicantName=publicText(data.applicantName,160);data.email=data.email.trim().toLowerCase();data.phone=publicText(data.phone,40)
          if(!Number.isInteger(Number(data.traineeCount||1))||Number(data.traineeCount||1)<1||Number(data.traineeCount||1)>100)throw new APIError('Invalid number of trainees.',400)

          data.reference ||=
            'KV-' +
            new Date().toISOString().slice(2, 7).replace('-', '') +
            '-' +
            crypto.randomUUID().slice(0, 8).toUpperCase()
        }
        return data
      },
    ],
    afterChange:[async({doc,operation,req,context})=>{
      if(operation!=='create'||context.skipEmail)return doc
      const settings=await emailSettings(req)
      const intake:any=typeof doc.intake==='object'?doc.intake:await req.payload.findByID({collection:'intakes',id:doc.intake,depth:0,overrideAccess:true,req})
      await sendSafe(req,doc.email,applicationReceived(doc,intake,settings),{collection:'applications',id:doc.id},settings)
      await sendSafe(req,staffEmails(settings),newApplication(doc,intake,settings),undefined,settings)
      return doc
    }],
  },
  endpoints: [
    {path:'/mine',method:'get',handler:async(req)=>{
      const student=await activeStudent(req);if(!student)return Response.json({error:'Portal access unavailable.'},{status:403})
      const result=await req.payload.find({collection:'applications',where:{student:{equals:student.id}},depth:1,limit:100,sort:'-createdAt',overrideAccess:true,req})
      return Response.json({docs:result.docs.map((doc:any)=>({reference:doc.reference,status:doc.status,intake:doc.intake,paymentStatus:doc.paymentStatus,mpesaCode:doc.mpesaCode,createdAt:doc.createdAt}))})
    }},
    {path:'/lookup',method:'post',handler:actionEndpoint(async(req,body)=>{
      requireTrustedForm(req)
      if(!validEmail(body.email)||!publicText(body.reference,100))throw new APIError('Application not found.',404)
      const result=await req.payload.find({collection:'applications',where:{and:[{reference:{equals:body.reference.trim()}},{email:{equals:body.email.trim().toLowerCase()}}]},depth:1,limit:1,overrideAccess:true,req})
      if(!result.docs[0])throw new APIError('Application not found.',404)
      return safeApplication(result.docs[0],await emailSettings(req))
    })},
    {path:'/:reference/mpesa',method:'post',handler:actionEndpoint(async(req,body)=>{
      requireTrustedForm(req)
      if(!validEmail(body.email)||!publicText(req.routeParams?.reference,100))throw new APIError('Application not found.',404)
      const code=publicText(body.mpesaCode,40).toUpperCase()
      if(!/^[A-Z0-9]{6,20}$/.test(code))throw new APIError('Enter a valid M-Pesa confirmation code.',400)
      const result=await req.payload.find({collection:'applications',where:{and:[{reference:{equals:String(req.routeParams?.reference)}},{email:{equals:body.email.trim().toLowerCase()}}]},limit:1,depth:0,overrideAccess:true,req})
      const application:any=result.docs[0]
      if(!application)throw new APIError('Application not found.',404)
      if(!['new','awaiting-payment','payment-submitted'].includes(application.status))throw new APIError('This application is no longer awaiting payment.',409)
      if(application.mpesaCode===code&&application.status==='payment-submitted')return {success:true,reference:application.reference,status:application.status}
      const doc=await (req.payload as any).update({collection:'applications',id:application.id,data:{mpesaCode:code,mpesaSubmittedAt:new Date().toISOString(),status:'payment-submitted'},overrideAccess:true,req})
      const settings=await emailSettings(req);await sendSafe(req,staffEmails(settings),mpesaSubmitted(doc,settings),{collection:'applications',id:doc.id},settings)
      return {success:true,reference:doc.reference,status:doc.status}
    })},
    {
      path: '/:id/confirm',
      method: 'post',
      handler: actionEndpoint((req, body) =>
        confirmApplication(req, String(req.routeParams?.id), body),
      ),
    },
    {
      path: '/:id/reject',
      method: 'post',
      handler: actionEndpoint(async (req, body) => {
        if (!isRole(req.user, 'admin', 'registrar', 'finance')) throw new Error('Not authorised')
        const doc: any = await req.payload.update({
          collection: 'applications',
          id: String(req.routeParams?.id),
          data: { status: 'rejected' },
          overrideAccess: false,
          req,
        })
        const settings=await emailSettings(req)
        await sendSafe(req,doc.email,paymentRejected(doc,publicText(body.reason,2000),settings),{collection:'applications',id:doc.id},settings)
        return { success: true }
      }),
    },
  ],
  fields: [
    {name:'tumizi',type:'json',admin:{readOnly:true,description:'Tumizi collection attempts and authoritative payment reconciliation. Review split, late or reversed payments before granting access.'},access:{read:({req})=>isRole(req.user,'admin','registrar','finance'),create:()=>false,update:()=>false}},
    {
      name: 'actions',
      type: 'ui',
      admin: {
        components: { Field: '/components/admin/ConfirmPaymentButton#ConfirmPaymentButton' },
      },
    },
    { name: 'reference', type: 'text', unique: true, index: true, admin: { readOnly: true } },
    {
      name: 'mpesaCode',
      access: {
        create: ({ req }) => isRole(req.user, 'admin', 'registrar', 'finance'),
        update: ({ req }) => isRole(req.user, 'admin', 'registrar', 'finance'),
      },
      type: 'text',
      index: true,
    },
    {
      name: 'mpesaSubmittedAt',
      access: {
        create: ({ req }) => isRole(req.user, 'admin', 'registrar', 'finance'),
        update: ({ req }) => isRole(req.user, 'admin', 'registrar', 'finance'),
      },
      type: 'date',
    },
    {
      name: 'student',
      access: {
        create: ({ req }) => isRole(req.user, 'admin', 'registrar', 'finance'),
        update: ({ req }) => isRole(req.user, 'admin', 'registrar', 'finance'),
      },
      type: 'relationship',
      relationTo: 'students',
    },
    {
      name: 'confirmedBy',
      access: {
        create: ({ req }) => isRole(req.user, 'admin', 'registrar', 'finance'),
        update: ({ req }) => isRole(req.user, 'admin', 'registrar', 'finance'),
      },
      type: 'relationship',
      relationTo: 'users',
      admin: { readOnly: true },
    },
    {
      name: 'confirmedAt',
      access: {
        create: ({ req }) => isRole(req.user, 'admin', 'registrar', 'finance'),
        update: ({ req }) => isRole(req.user, 'admin', 'registrar', 'finance'),
      },
      type: 'date',
      admin: { readOnly: true },
    },
    {
      name: 'trainees',
      type: 'array',
      fields: [
        { name: 'fullName', type: 'text', required: true },
        { name: 'email', type: 'email', required: true },
        { name: 'phone', type: 'text' },
      ],
    },
    { name: 'emailLog', type: 'json', admin: { readOnly: true } },
    { name: 'applicantName', type: 'text', required: true },
    { name: 'email', type: 'email', required: true, index: true },
    { name: 'phone', type: 'text', required: true },
    { name: 'country', type: 'text' },
    { name: 'organization', type: 'text' },
    { name: 'traineeCount', type: 'number', min: 1, defaultValue: 1 },
    { name: 'referralSource', type: 'text' },
    { name: 'intake', type: 'relationship', relationTo: 'intakes', required: true, index: true },
    { name: 'agreedToPolicies', type: 'checkbox', required: true, defaultValue: false },
    {
      name: 'paymentMethod',
      type: 'select',
      options: ['M-Pesa', 'PayPal or card', 'Bank transfer', 'Cash at the office'],
    },
    {
      name: 'paymentStatus',
      access: {
        create: ({ req }) => isRole(req.user, 'admin', 'registrar', 'finance'),
        update: ({ req }) => isRole(req.user, 'admin', 'registrar', 'finance'),
      },
      type: 'select',
      defaultValue: 'pending',
      options: ['pending', 'paid', 'failed', 'refunded'],
    },
    {
      name: 'status',
      access: {
        create: ({ req }) => isRole(req.user, 'admin', 'registrar', 'finance'),
        update: ({ req }) => isRole(req.user, 'admin', 'registrar', 'finance'),
      },
      type: 'select',
      defaultValue: 'new',
      options: [
        'new',
        'awaiting-payment',
        'payment-submitted',
        'confirmed',
        'rejected',
        'cancelled',
        'reviewing',
      ],
    },
    {
      name: 'notes',
      type: 'textarea',
      access: {
        read: ({ req }) => Boolean(req.user),
        update: ({ req }) => isRole(req.user, 'admin', 'registrar', 'finance'),
      },
    },
  ],
}
