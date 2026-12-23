import type { PayloadRequest } from 'payload'
import { can, idOf, isStaff, type Section } from '../access/roles'
import { emailSettings, sendSafe } from './email/send'
import { staffNotice } from './email/templates'

type Notice = {
  kind: 'payment' | 'application' | 'enquiry' | 'intake-full' | 'announcement'
  section: Section
  text: string
  detail?: string
  record: { collection: string; id: string | number }
}
/** The tick on My profile that each kind of news belongs to. */
const CHOICE: Partial<Record<Notice['kind'], string>> = {
  payment: 'emailOnPayment',
  application: 'emailOnApplication',
  enquiry: 'emailOnEnquiry',
  'intake-full': 'emailOnIntakeFull',
}

/** Adds a notification, and emails the staff who asked to hear about this kind of news. */
export async function notify(req: PayloadRequest, notice: Notice) {
  const cms = req.payload as any
  try {
    await cms.create({
      collection: 'notifications',
      req,
      overrideAccess: true,
      data: {
        text: notice.text.slice(0, 300),
        detail: notice.detail?.slice(0, 300),
        kind: notice.kind,
        section: notice.section,
        recordCollection: notice.record.collection,
        recordId: String(notice.record.id),
      },
    })
    const choice = CHOICE[notice.kind]
    if (!choice) return
    const { docs } = await cms.find({
      collection: 'users',
      where: { and: [{ [choice]: { equals: true } }, { removedAt: { exists: false } }] },
      pagination: false,
      depth: 0,
      overrideAccess: true,
      req,
    })
    const settings = await emailSettings(req)
    for (const user of docs)
      if (isStaff(user) && can(user, notice.section))
        await sendSafe(req, user.email, staffNotice(notice, settings), undefined, settings)
  } catch (error) {
    // News about a payment must never stop the payment itself.
    req.payload.logger.error({ err: error, msg: 'A notification could not be saved' })
    if ((req as any).transactionID) throw error
  }
}

export const NOTIFICATIONS_SHOWN = 100
/** The latest notifications this person may see, with whether they have read each one. */
export async function notificationsFor(req: PayloadRequest) {
  const { docs } = await (req.payload as any).find({
    collection: 'notifications',
    limit: NOTIFICATIONS_SHOWN,
    sort: '-createdAt',
    depth: 0,
    overrideAccess: false,
    // Who else has read it is nobody's business, so only this person's own mark leaves here.
    showHiddenFields: false,
    req,
  })
  if (!docs.length) return []
  const read = await (req.payload as any).find({
    collection: 'notifications',
    where: { and: [{ id: { in: docs.map((d: any) => d.id) } }, { readBy: { in: [req.user!.id] } }] },
    pagination: false,
    depth: 0,
    select: { text: true },
    overrideAccess: true,
    req,
  })
  const mine = new Set(read.docs.map((d: any) => d.id))
  return docs.map((doc: any) => ({
    id: doc.id,
    kind: doc.kind as Notice['kind'],
    text: doc.text as string,
    detail: (doc.detail || '') as string,
    collection: doc.recordCollection as string,
    recordId: doc.recordId as string,
    at: doc.createdAt as string,
    read: mine.has(doc.id),
  }))
}
/** How many of them this person has not read yet, for the bell. */
export const unreadFor = async (req: PayloadRequest) =>
  (await notificationsFor(req)).filter((item: any) => !item.read).length
export async function markRead(req: PayloadRequest, id?: unknown) {
  const items = await notificationsFor(req)
  for (const item of items.filter((x: any) => !x.read && (id == null || String(x.id) === String(id)))) {
    const doc = await (req.payload as any).findByID({
      collection: 'notifications',
      id: item.id,
      depth: 0,
      overrideAccess: true,
      req,
    })
    await (req.payload as any).update({
      collection: 'notifications',
      id: item.id,
      data: { readBy: [...(doc.readBy || []).map(idOf), req.user!.id] },
      depth: 0,
      overrideAccess: true,
      req,
    })
  }
  return { success: true }
}
