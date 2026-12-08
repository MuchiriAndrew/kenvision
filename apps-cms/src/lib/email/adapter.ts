import type { EmailAdapter } from 'payload'
import { resendAdapter } from '@payloadcms/email-resend'
// Payload's built-in auth email path supplies HTML only. Preserve link URLs in its plain-text part.
const plainText = (html:string) => html.replace(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi,(_,href,label)=>`${label}: ${href}`).replace(/<\/(?:p|h1|td|tr)>/gi,'\n\n').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").trim()
export const transactionalEmailAdapter: EmailAdapter = ({payload}) => {
 const adapter=process.env.RESEND_API_KEY ? resendAdapter({apiKey:process.env.RESEND_API_KEY,defaultFromAddress:process.env.EMAIL_FROM||'no-reply@kenvisiontechniks.com',defaultFromName:'Kenvision Techniks'})({payload}) : null
 return {name:adapter?.name||'kenvision-console',defaultFromAddress:adapter?.defaultFromAddress||process.env.EMAIL_FROM||'no-reply@kenvisiontechniks.com',defaultFromName:'Kenvision Techniks',sendEmail:async(message)=>{
  const email={...message,text:message.text||plainText(String(message.html||''))}
  if(adapter)return adapter.sendEmail(email)
  payload.logger.info({msg:'Email preview (delivery disabled: RESEND_API_KEY is unset)',email})
  return {logged:true}
 }}
}
