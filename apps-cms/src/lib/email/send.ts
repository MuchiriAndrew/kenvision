import type { PayloadRequest } from 'payload'
import { withContext } from '../context'
import { described, phrase, record as remember } from '../history'
import { firstName } from '../text'
import type { EmailContent } from './templates'

export const emailSettings = (req: PayloadRequest) =>
  (req.payload as any).findGlobal({ slug: 'site-settings', depth: 1, overrideAccess: true, req })
export const staffEmails = (settings: any): string[] => [
  ...new Set<string>(
    [
      ...(settings.emailSettings?.staffNotificationEmails || []).map((item: any) => item.email),
      ...(process.env.STAFF_NOTIFICATION_EMAILS || '').split(','),
    ]
      .map((email: string) => email.trim())
      .filter(Boolean),
  ),
]
const domainOf = (address: string) => address.split('@')[1]?.toLowerCase()
/** The mail server refuses senders from other domains, so those keep the address set on the server. */
const sender = (from: any) => {
  const usual = process.env.EMAIL_FROM || 'no-reply@kenvisiontechniks.com'
  if (!from?.fromName && !from?.fromEmail) return {}
  const address =
    from.fromEmail && domainOf(from.fromEmail) === domainOf(usual) ? from.fromEmail : usual
  const name = String(from.fromName || process.env.EMAIL_FROM_NAME || 'Kenvision Techniks')
  return { from: `"${name.replace(/["\\\r\n]/g, '')}" <${address}>` }
}
/** Who an email went to, for the change history. The address itself stays in the record's own log. */
type EmailRecord = { collection: string; id: string | number; to?: string; quiet?: boolean }

/** Sends one email. It never throws: the result says whether the email went out. */
export const sendSafe = async (
  req: PayloadRequest,
  to: string | string[],
  content: EmailContent,
  record?: EmailRecord,
  settings: any = {},
): Promise<{ status: string }> => {
  let status = 'sent'
  let reason: string | undefined
  try {
    if (!(Array.isArray(to) ? to.length : to)) {
      status = 'skipped'
      reason = 'No recipient configured'
    } else {
      const from = settings.emailSettings
      const result: any = await req.payload.sendEmail({
        to,
        ...content,
        ...sender(from),
        replyTo: from?.replyTo || undefined,
      })
      if (result?.logged === true) status = 'logged'
      else if (Array.isArray(result?.rejected) && result.rejected.length) {
        status = 'failed'
        reason = 'The mail server rejected one or more recipients.'
      }
    }
  } catch {
    status = 'failed'
    reason = 'Email transport failed; staff can resend after correcting email configuration.'
    req.payload.logger.error({
      msg: 'Kenvision transactional email failed',
      subject: content.subject,
    })
  }
  if (record) {
    try {
      const cms = req.payload as any
      const doc = await cms.findByID({
        collection: record.collection,
        id: record.id,
        overrideAccess: true,
        depth: 0,
        req,
      })
      if ('emailLog' in doc) {
        const log = Array.isArray(doc.emailLog) ? doc.emailLog : []
        await cms.update({
          collection: record.collection,
          id: record.id,
          overrideAccess: true,
          req: withContext(req, { skipEmail: true, history: false }),
          data: {
            emailLog: [
              ...log,
              {
                subject: content.subject,
                status,
                at: new Date().toISOString(),
                ...(reason ? { reason } : {}),
              },
            ].slice(-100),
          },
        })
      }
      if (!record.quiet) {
        const about = described[record.collection]
        const name = record.to || (about?.person ? firstName(about.title(doc)) : '')
        await remember(req, {
          action:
            status === 'failed'
              ? `An email${name ? ` to ${name}` : ''} could not be sent`
              : `Email sent${name ? ` to ${name}` : ''}`,
          kind: 'email',
          section: about?.section || 'Emails',
          record: {
            collection: record.collection,
            id: record.id,
            title: about ? about.title(doc) || phrase(record.collection, doc) : undefined,
          },
          changes: [{ label: 'Subject', to: content.subject }],
        })
      }
    } catch {
      req.payload.logger.error({
        msg: 'Kenvision email delivery log could not be saved',
        collection: record.collection,
        id: record.id,
      })
    }
  }
  return { status }
}
