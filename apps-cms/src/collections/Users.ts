import { emailSettings, sendSafe } from '../lib/email/send'
import { requireTrustedForm, validEmail } from '../lib/forms'
import { passwordReset } from '../lib/email/templates'
import type { CollectionConfig } from 'payload'
import { hasRole, isRole } from '../access/roles'
const ownOrAdmin = ({ req }: any) =>
  isRole(req.user, 'super-admin') ? true : req.user ? { id: { equals: req.user.id } } : false
const adminField = ({ req }: any) => isRole(req.user, 'super-admin')
export const Users: CollectionConfig = {
  slug: 'users',
  admin: { useAsTitle: 'fullName', group: 'Settings' },
  access: {
    admin: ({ req }) =>
      Boolean(req.user && isRole(req.user, 'super-admin', 'registrar', 'finance', 'editor')),
    read: ownOrAdmin,
    update: ownOrAdmin,
    create: async ({ req }) =>
      isRole(req.user, 'super-admin') ||
      (await req.payload.count({ collection: 'users', overrideAccess: true, req })).totalDocs === 0,
    delete: hasRole('super-admin'),
  },
  auth: {
    tokenExpiration: 60 * 60 * 8,
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    cookies: { secure: process.env.NODE_ENV === 'production', sameSite: 'Lax' },
    forgotPassword: {
      expiration: 86400000,
      generateEmailSubject: () => 'Reset your Kenvision password',
      generateEmailHTML: async ({ token, req } = {}) => {
        const settings=req ? await (req.payload as any).findGlobal({slug:'site-settings',depth:1,overrideAccess:true,req}) : {}
        return passwordReset(token||'',settings).html
      },

    },
  },
  endpoints:[{path:'/request-reset',method:'post',handler:async(req)=>{
    requireTrustedForm(req)
    const body=req.json?await req.json():{}
    const message='If that email exists, a password reset link has been sent.'
    if(!validEmail(body.email))return Response.json({success:true,message})
    const cms=req.payload as any
    const result=await cms.find({collection:'users',where:{email:{equals:body.email.trim().toLowerCase()}},depth:0,limit:1,overrideAccess:true,req})
    const user=result.docs[0]
    if(user){
      try{
        const token=await cms.forgotPassword({collection:'users',data:{email:user.email},disableEmail:true,req})
        const settings=await emailSettings(req)
        await sendSafe(req,user.email,passwordReset(token,settings),{collection:'users',id:user.id},settings)
      }catch{req.payload.logger.error({msg:'Password reset invitation could not be generated'})}
    }
    return Response.json({success:true,message})
  }}],
  hooks: {
    beforeValidate: [
      ({ data, originalDoc }) => {
        if (
          data?.password &&
          (data.password.length < 10 ||
            data.password.toLowerCase() === (data.email || originalDoc?.email)?.toLowerCase() ||
            ['password123', '1234567890', 'qwerty12345'].includes(data.password.toLowerCase()))
        )
          throw new Error(
            'Use a password of at least 10 characters that is not common or your email.',
          )
        return data
      },
    ],
  },
  fields: [
    {name:'emailLog',type:'json',admin:{readOnly:true},access:{read:({req})=>isRole(req.user,'admin'),create:()=>false,update:()=>false}},
    { name: 'fullName', type: 'text' },
    { name: 'phone', type: 'text' },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'super-admin',
      options: ['super-admin', 'registrar', 'finance', 'editor', 'student', 'admin'],
      access: { create: adminField, update: adminField },
    },
    {
      name: 'student',
      type: 'relationship',
      relationTo: 'students',
      access: { create: adminField, update: adminField },
    },
  ],
}
