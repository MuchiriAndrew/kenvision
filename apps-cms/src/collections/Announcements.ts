import { emailSettings, sendSafe } from '../lib/email/send'
import { announcementEmail } from '../lib/email/templates'
import type { CollectionConfig } from 'payload'
import { activeStudent, isRole, authenticated, hasRole } from '../access/roles'

export const Announcements: CollectionConfig = {
  slug: 'announcements',
  admin: {
    group: 'Training',
    useAsTitle: 'title',
    defaultColumns: ['title', 'published', 'postedAt'],
  },
  access: {
    read: async ({ req }) => {
      if (isRole(req.user, 'admin', 'registrar', 'editor')) return true
      const student = await activeStudent(req)
      if (!student) return false
      const enrollments = await req.payload.find({
        collection: 'enrollments',
        where: { student: { equals: student.id } },
        depth: 0,
        limit: 1000,
        overrideAccess: true,
        req,
      })
      return {
        and: [
          { published: { equals: true } },
          {
            or: [
              { audience: { equals: 'all' } },
              {
                and: [
                  { audience: { equals: 'course' } },
                  { course: { in: student.access?.courses || [] } },
                ],
              },
              {
                and: [
                  { audience: { equals: 'intake' } },
                  {
                    intake: {
                      in: enrollments.docs.map((e: any) =>
                        typeof e.intake === 'object' ? e.intake.id : e.intake,
                      ),
                    },
                  },
                ],
              },
            ],
          },
        ],
      } as any
    },
    create: hasRole('admin', 'editor', 'registrar', 'registrar'),
    update: hasRole('admin', 'editor', 'registrar', 'registrar'),
    delete: hasRole('admin'),
  },
  hooks:{afterChange:[async({doc,previousDoc,req,context})=>{
    if(context.skipEmail||!doc.published||!doc.notifyByEmail||(previousDoc?.published&&previousDoc?.notifyByEmail))return doc
    const cms=req.payload as any;const settings=await emailSettings(req)
    let ids:any[]|null=null
    if(doc.audience==='intake'){
      const enrollment=await cms.find({collection:'enrollments',where:{and:[{intake:{equals:typeof doc.intake==='object'?doc.intake.id:doc.intake}},{status:{in:['confirmed','in-progress','completed']}}]},depth:0,limit:0,overrideAccess:true,req})
      ids=enrollment.docs.map((e:any)=>typeof e.student==='object'?e.student.id:e.student)
    }
    const where:any={and:[{'access.portalAccess':{equals:'active'}},{or:[{'access.accessExpiresAt':{exists:false}},{'access.accessExpiresAt':{greater_than:new Date().toISOString()}}]}]}
    if(ids)where.and.push({id:{in:ids}})
    if(doc.audience==='course')where.and.push({'access.courses':{contains:typeof doc.course==='object'?doc.course.id:doc.course}})
    const recipients=await cms.find({collection:'students',where,depth:0,limit:0,overrideAccess:true,req})
    for(const student of recipients.docs)await sendSafe(req,student.email,announcementEmail(doc,settings),{collection:'announcements',id:doc.id},settings)
    return doc
  }]},
  fields: [
    {name:'notifyByEmail',type:'checkbox',defaultValue:false,admin:{description:'Email the audience once when this announcement is published.'}},
    {name:'emailLog',type:'json',admin:{readOnly:true},access:{read:({req})=>isRole(req.user,'admin','registrar','editor'),create:()=>false,update:()=>false}},
    { name: 'audience', type: 'select', defaultValue: 'all', options: ['all', 'intake', 'course'] },
    { name: 'course', type: 'relationship', relationTo: 'courses' },
    { name: 'title', type: 'text', required: true },
    { name: 'message', type: 'textarea', required: true },
    { name: 'intake', type: 'relationship', relationTo: 'intakes' },
    { name: 'postedAt', type: 'date', defaultValue: () => new Date().toISOString() },
    { name: 'published', type: 'checkbox', defaultValue: false },
  ],
}
