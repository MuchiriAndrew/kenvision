import type { EmailAdapter } from 'payload'
import { resendAdapter } from '@payloadcms/email-resend'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { emailMode, smtpOptions } from './config'
// Payload's built-in auth email path supplies HTML only. Preserve link URLs in its plain-text part.
export const plainText = (html:string) => html.replace(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi,(_,href,label)=>`${label}: ${href}`).replace(/<\/(?:p|h1|td|tr)>/gi,'\n\n').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").trim()
export const transactionalEmailAdapter: EmailAdapter = ({payload}) => {
  const mode=emailMode()
  const defaultFromAddress=process.env.EMAIL_FROM || 'no-reply@kenvisiontechniks.com'
  const defaultFromName=process.env.EMAIL_FROM_NAME || 'Kenvision Techniks'
  // Validate/authenticate separately during deployment. Do not make application
  // startup depend on the mail server or create an Ethereal test mailbox.
  let smtp:ReturnType<typeof nodemailerAdapter> | undefined
  const resend=mode==='resend' && process.env.RESEND_API_KEY ? resendAdapter({apiKey:process.env.RESEND_API_KEY,defaultFromAddress,defaultFromName})({payload}) : null
  return {name:`kenvision-${mode}`,defaultFromAddress,defaultFromName,sendEmail:async(message)=>{
    const email={...message,text:message.text||plainText(String(message.html||'')),replyTo:message.replyTo || process.env.EMAIL_REPLY_TO || undefined}
    if(mode==='smtp') {
      // No fallback on failure: callers must record the send as failed.
      smtp ??= nodemailerAdapter({defaultFromAddress,defaultFromName,transportOptions:smtpOptions(),skipVerify:true})
      return (await smtp)({payload}).sendEmail(email)
    }
    if(mode==='resend') {
      if(!resend)throw new Error('The selected email provider is not configured.')
      return resend.sendEmail(email)
    }
    // Never put password reset tokens, message bodies or student data in logs.
    payload.logger.info({msg:'Email delivery disabled',subject:(message as any).subject})
    return {logged:true}
  }}
}
