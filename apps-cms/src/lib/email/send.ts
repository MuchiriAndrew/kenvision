import type { PayloadRequest } from 'payload'
import type { EmailContent } from './templates'

export const emailSettings = (req: PayloadRequest) => (req.payload as any).findGlobal({slug:'site-settings',depth:1,overrideAccess:true,req})
export const staffEmails = (settings:any): string[] => [...new Set<string>([
 ...(settings.emailSettings?.staffNotificationEmails || []).map((item:any)=>item.email),
 ...(process.env.STAFF_NOTIFICATION_EMAILS || '').split(','),
].map((email:string)=>email.trim()).filter(Boolean))]
export const sendSafe = async (req:PayloadRequest, to:string|string[], content:EmailContent, record?:{collection:string;id:string|number}, settings:any={}) => {
 let status='sent'; let reason:string|undefined
 try {
  if (!(Array.isArray(to) ? to.length : to)) { status='skipped'; reason='No recipient configured' }
  else await req.payload.sendEmail({to,...content,replyTo:settings.emailSettings?.replyTo||undefined})
 } catch {
  status='failed'; reason='Email transport failed; staff can resend after correcting email configuration.'
  req.payload.logger.error({msg:'Kenvision transactional email failed',subject:content.subject})
 }
 if(record) {
  try {
   const cms=req.payload as any
   const doc=await cms.findByID({collection:record.collection,id:record.id,overrideAccess:true,depth:0,req})
   const log=Array.isArray(doc.emailLog)?doc.emailLog:[]
   await cms.update({collection:record.collection,id:record.id,overrideAccess:true,req:{...req,context:{...req.context,skipEmail:true}},context:{skipEmail:true},data:{emailLog:[...log,{subject:content.subject,status:!process.env.RESEND_API_KEY&&status==='sent'?'logged':status,at:new Date().toISOString(),...(reason?{reason}:{})}].slice(-100)}})
  }catch { req.payload.logger.error({msg:'Kenvision email delivery log could not be saved',collection:record.collection,id:record.id}) }
 }
 return {status}
}
