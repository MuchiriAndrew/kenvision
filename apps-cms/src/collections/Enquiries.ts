import { emailSettings, sendSafe, staffEmails } from '../lib/email/send'
import { enquiryReceived, newEnquiry } from '../lib/email/templates'
import { requireTrustedForm, publicText, validEmail } from '../lib/forms'
import { APIError } from 'payload'
import type { CollectionConfig } from 'payload'
import { hasRole } from '../access/roles'

export const Enquiries: CollectionConfig = {
  slug: 'enquiries',
  admin: {
    listSearchableFields: ['name', 'email'],
    group: 'Admissions',
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'topic', 'status', 'createdAt'],
  },
  access: {
    read: hasRole('admin', 'editor'),
    create: () => true,
    update: hasRole('admin', 'editor'),
    delete: hasRole('admin'),
  },
  hooks: {
    beforeValidate: [({data,operation,req}) => {
      if(operation !== 'create' || !data) return data
      requireTrustedForm(req)
      if(!validEmail(data.email) || !publicText(data.name,160) || !publicText(data.message,8000)) throw new APIError('Enter your name, valid email and message.',400)
      data.name=publicText(data.name,160); data.email=data.email.trim().toLowerCase(); data.message=publicText(data.message,8000)
      data.type=['general','corporate-training','site-survey'].includes(data.type)?data.type:'general'; data.status='new'
      return data
    }],
    afterChange: [async({doc,operation,req,context})=>{
      if(operation!=='create'||context.skipEmail) return doc
      const settings=await emailSettings(req)
      await sendSafe(req,doc.email,enquiryReceived(doc,settings),{collection:'enquiries',id:doc.id},settings)
      await sendSafe(req,staffEmails(settings),newEnquiry(doc,settings),{collection:'enquiries',id:doc.id},settings)
      return doc
    }],
  },
  fields: [
    {name:'emailLog',type:'json',admin:{readOnly:true},access:{read:({req})=>Boolean(req.user),create:()=>false,update:()=>false}},
    {
      name: 'type',
      type: 'select',
      defaultValue: 'general',
      options: ['general', 'corporate-training', 'site-survey'],
    },
    { name: 'organization', type: 'text' },
    { name: 'traineeCount', type: 'number', min: 1 },
    { name: 'siteLocation', type: 'text' },
    { name: 'servicesWanted', type: 'text', hasMany: true },
    { name: 'name', type: 'text', required: true },
    { name: 'email', type: 'email', required: true },
    { name: 'phone', type: 'text' },
    { name: 'topic', type: 'text' },
    { name: 'message', type: 'textarea', required: true },
    {
      name: 'status',
      admin: { components: { Cell: '/components/admin/StatusCell#StatusCell' } },
      type: 'select',
      defaultValue: 'new',
      options: ['new', 'in-progress', 'closed'],
    },
  ],
}
