import { APIError, type PayloadRequest } from 'payload'
import { can, idOf, isSuper } from '../access/roles'
import { NO_ACCESS, noteIfFull, openAccount, placeApplication, sendInvite, welcome } from './admissions'
import { inTransaction, withContext } from './context'
import { emailSettings, sendSafe } from './email/send'
import { paymentRejected } from './email/templates'
import { HOLDS_PLACE, placesTaken } from './intakes'
import { notify } from './notify'
import { confirmChecks } from './checks'
import { canSend, REJECTION_REASONS } from './rejection'
import { CASH_MESSAGE, money, paidBy } from './text'

export { CASH_MESSAGE, confirmChecks }
export const CONFIRMED = ['confirmed', 'paid']
export const REJECTED = ['rejected', 'failed']
type Id = string | number

export const cleanCode = (code: unknown) =>
  String(code ?? '')
    .trim()
    .toUpperCase() || null

const get = (req: PayloadRequest, collection: string, id: unknown, depth = 0) =>
  (req.payload as any).findByID({ collection, id, depth, req, overrideAccess: true })
// `settling` tells the application's own hooks that the payment is already being looked after.
const set = (req: PayloadRequest, collection: string, id: unknown, data: any) =>
  (req.payload as any).update({
    collection,
    id,
    data,
    depth: 0,
    req: withContext(req, { settling: true }),
    overrideAccess: true,
  })

/** The code must be new, unless the payment that used it was rejected. */
export async function codeTaken(req: PayloadRequest, code: string | null, except?: Id) {
  if (!code) return false
  const { totalDocs } = await req.payload.count({
    collection: 'payments',
    where: {
      and: [
        { mpesaCode: { equals: code } },
        { status: { not_in: REJECTED } },
        ...(except ? [{ id: { not_equals: except } }] : []),
      ],
    },
    req,
    overrideAccess: true,
  })
  return totalDocs > 0
}
/** The booking a payment belongs to, when staff record it by student and class. */
export async function matchingApplication(req: PayloadRequest, student: unknown, intake: unknown) {
  if (!student || !intake) return null
  const person = await get(req, 'students', idOf(student))
  const { docs } = await (req.payload as any).find({
    collection: 'applications',
    where: {
      and: [
        { intake: { equals: idOf(intake) } },
        { archivedAt: { exists: false } },
        { status: { not_in: ['rejected', 'cancelled'] } },
        { or: [{ student: { equals: person.id } }, { email: { equals: person.email } }] },
      ],
    },
    sort: '-createdAt',
    limit: 1,
    depth: 0,
    req,
    overrideAccess: true,
  })
  return docs[0] || null
}

/** D1: a payment to check, made when a student sends a code or Tumizi needs a person to look. */
export async function submitPayment(
  req: PayloadRequest,
  application: any,
  details: { code: string | null; amount?: number; currency?: string; notes?: string },
) {
  const cms = req.payload as any
  const intake = await get(req, 'intakes', idOf(application.intake))
  const waiting = await cms.find({
    collection: 'payments',
    where: {
      and: [{ application: { equals: application.id } }, { status: { equals: 'pending' } }],
    },
    limit: 1,
    depth: 0,
    req,
    overrideAccess: true,
  })
  const expected = Number(intake.fee || 0) * Number(application.traineeCount || 1)
  const data = {
    application: application.id,
    student: idOf(application.student),
    intake: intake.id,
    payerName: application.applicantName,
    method: 'M-Pesa',
    amount: details.amount ?? expected,
    currency: details.currency || intake.currency || 'KES',
    mpesaCode: details.code,
    paidAt: new Date().toISOString(),
    status: 'pending',
    ...(details.notes ? { notes: details.notes } : {}),
  }
  const quiet = withContext(req, { settling: true })
  return waiting.docs[0]
    ? set(quiet, 'payments', waiting.docs[0].id, data)
    : cms.create({ collection: 'payments', data, depth: 0, req: quiet, overrideAccess: true })
}

const allowed = (req: PayloadRequest, payment?: any) => {
  if (!can(req.user, 'payments')) throw new APIError(NO_ACCESS, 403)
  if (payment?.method === 'Cash' && !isSuper(req.user)) throw new APIError(CASH_MESSAGE, 403)
}
const whose = (payment: any) => (payment.payerName ? `${payment.payerName}’s` : 'a')

type Result = { payment: any; problem?: string }
/** Marks a payment confirmed inside a transaction, and the application as paid. */
async function settle(
  tx: PayloadRequest,
  payment: any,
  by: { user?: Id; name?: string },
): Promise<Result> {
  await set(
    withContext(tx, {
      history: {
        action: `Confirmed ${whose(payment)} payment of ${money(payment.currency, payment.amount)}`,
        kind: 'status',
        ...(by.name ? { who: by.name } : {}),
      },
    }),
    'payments',
    payment.id,
    {
      status: 'confirmed',
      confirmedBy: by.user,
      confirmedAt: new Date().toISOString(),
      rejectionReason: null,
      rejectionMessage: null,
      rejectedBy: null,
      rejectedAt: null,
    },
  )
  if (payment.application) {
    const application = await get(tx, 'applications', idOf(payment.application))
    if (application.status === 'confirmed') return { payment }
    await set(withContext(tx, { history: false }), 'applications', application.id, {
      paymentStatus: 'paid',
      status: ['rejected', 'cancelled'].includes(application.status)
        ? application.status
        : 'payment-submitted',
      ...(payment.mpesaCode ? { mpesaCode: payment.mpesaCode } : {}),
      // The class on the checked payment is the one the student paid for.
      ...(payment.intake && !application.intake ? { intake: idOf(payment.intake) } : {}),
    })
    if (['rejected', 'cancelled'].includes(application.status))
      return { payment, problem: 'This application was closed. Open it to decide what happens next' }
    if (idOf(application.intake) !== idOf(payment.intake))
      return { payment, problem: 'The application is for a different class. Check it, then confirm the place' }
  }
  return { payment }
}

export const confirmPayment = async (req: PayloadRequest, id: string) => {
  allowed(req)
  const result = await inTransaction(req, async (tx, lock) => {
    await lock('payments', id)
    const payment = await get(tx, 'payments', id)
    allowed(tx, payment)
    // PAY-10: the row is locked, so the second person always sees the first one's answer.
    if (CONFIRMED.includes(payment.status)) throw new APIError('This payment is already confirmed', 409)
    if (payment.status !== 'pending') throw new APIError('Put this payment back in the list to check first', 409)
    const missing = confirmChecks(payment).find((check) => !check.done)
    if (missing) throw new APIError(MISSING[missing.label] || 'This payment is not complete', 400)
    return settle(tx, payment, { user: req.user!.id })
  })
  return finish(req, result)
}
const MISSING: Record<string, string> = {
  'Student chosen': 'Add the student’s name',
  'Intake chosen': 'Choose the class they are paying for',
  'Amount entered': 'Enter the amount',
  'Code or reference entered': 'Copy the code or reference from the payment message',
}

/** The payment is safe by now. Giving the place is a second step, so a full class never loses a payment. */
async function finish(req: PayloadRequest, { payment, problem }: Result) {
  if (problem) return { success: true, placed: false, message: problem }
  try {
    if (payment.application) {
      const application = await get(req, 'applications', idOf(payment.application))
      if (application.status === 'confirmed') return { success: true, placed: true }
      const placed = await inTransaction(req, (tx, lock) => placeApplication(tx, lock, application.id))
      return { success: true, placed: true, emailFailed: await welcome(req, placed) }
    }
    return await placeStudent(req, payment)
  } catch (error: any) {
    if (!(error instanceof APIError) && !error?.status) throw error
    // The student's own page and M-Pesa's message can arrive together. The first one gave the place.
    if (payment.application) {
      const application = await get(req, 'applications', idOf(payment.application))
      if (application.status === 'confirmed') return { success: true, placed: true }
    }
    return { success: true, placed: false, message: error.message }
  }
}

/** A payment recorded for a student who never applied: they get their place directly. */
async function placeStudent(req: PayloadRequest, payment: any) {
  const cms = req.payload as any
  const student = await get(req, 'students', idOf(payment.student))
  const outcome = await inTransaction(req, async (tx, lock) => {
    await lock('intakes', idOf(payment.intake))
    const intake = await get(tx, 'intakes', idOf(payment.intake))
    const { docs } = await cms.find({
      collection: 'enrollments',
      where: { and: [{ student: { equals: student.id } }, { intake: { equals: intake.id } }] },
      limit: 1,
      depth: 0,
      req: tx,
      overrideAccess: true,
    })
    if (docs[0] && HOLDS_PLACE.includes(docs[0].status)) return { intake, before: Infinity }
    const before = await placesTaken(tx, intake.id)
    if (intake.seatLimit && before >= intake.seatLimit) throw new APIError('This class is full', 409)
    if (docs[0])
      await set(tx, 'enrollments', docs[0].id, { status: 'confirmed', archivedAt: null })
    else
      await cms.create({
        collection: 'enrollments',
        data: { student: student.id, intake: intake.id, status: 'confirmed', source: 'staff' },
        req: withContext(tx, { settling: true }),
        overrideAccess: true,
      })
    const courses = [...(student.access?.courses || []), ...(intake.courses || [])].map(idOf)
    await openAccount(tx, student)
    await set(withContext(tx, { history: false }), 'students', student.id, {
      access: {
        ...student.access,
        courses: [...new Set(courses)],
        // Someone staff suspended stays out until staff let them back in.
        ...(student.access?.portalAccess === 'suspended'
          ? {}
          : { portalAccess: 'active', canBookClasses: true, canDownloadCertificates: true }),
      },
    })
    return { intake, before }
  })
  await noteIfFull(req, outcome.intake, outcome.before)
  // They were in the class already, or they can sign in already.
  if (outcome.before === Infinity || student.user) return { success: true, placed: true }
  const { status } = await sendInvite(req, student, outcome.intake, { collection: 'students', id: student.id })
  return { success: true, placed: true, emailFailed: status === 'failed' }
}

/** Where to write to the person who paid. */
async function payer(req: PayloadRequest, payment: any) {
  if (payment.application) {
    const application = await get(req, 'applications', idOf(payment.application))
    return {
      name: application.applicantName as string,
      email: application.email as string,
      reference: application.reference as string,
    }
  }
  const student = payment.student ? await get(req, 'students', idOf(payment.student)) : null
  return { name: student?.fullName || payment.payerName || '', email: student?.email || '', reference: '' }
}
const trainingPhone = async (req: PayloadRequest) => {
  const settings = await emailSettings(req)
  return { settings, phone: (settings.trainingPhone || settings.phone || '') as string }
}

/** D5: what a rejection takes away when the payment had been confirmed. */
async function takePlacesBack(tx: PayloadRequest, payment: any) {
  const cms = tx.payload as any
  const others = await cms.count({
    collection: 'payments',
    where: {
      and: [
        { id: { not_equals: payment.id } },
        { status: { in: CONFIRMED } },
        payment.application
          ? { application: { equals: idOf(payment.application) } }
          : {
              and: [
                { student: { equals: idOf(payment.student) } },
                { intake: { equals: idOf(payment.intake) } },
              ],
            },
      ],
    },
    req: tx,
    overrideAccess: true,
  })
  // Another confirmed payment for the same place still pays for it.
  if (others.totalDocs) return false
  const places = await cms.find({
    collection: 'enrollments',
    where: {
      and: [
        { status: { in: HOLDS_PLACE } },
        payment.application
          ? // Wherever staff have moved them since, this booking is what paid for the place.
            { application: { equals: idOf(payment.application) } }
          : {
              and: [
                { student: { equals: idOf(payment.student) } },
                { intake: { equals: idOf(payment.intake) } },
              ],
            },
      ],
    },
    pagination: false,
    depth: 0,
    req: tx,
    overrideAccess: true,
  })
  for (const place of places.docs) {
    await set(tx, 'enrollments', place.id, { status: 'pending-payment' })
    const left = await cms.count({
      collection: 'enrollments',
      where: {
        and: [{ student: { equals: idOf(place.student) } }, { status: { in: HOLDS_PLACE } }],
      },
      req: tx,
      overrideAccess: true,
    })
    if (!left.totalDocs) {
      const student = await get(tx, 'students', idOf(place.student))
      if (student.access?.portalAccess === 'active')
        await set(tx, 'students', student.id, { access: { ...student.access, portalAccess: 'none' } })
    }
  }
  return true
}

/** PAY-4 to PAY-7, and PAY-9 when the email does not go out. */
export const rejectPayment = async (req: PayloadRequest, id: string, body: any) => {
  allowed(req)
  const reason = String(body.reason || '')
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, 4000) : ''
  if (!(reason in REJECTION_REASONS)) throw new APIError('Choose why you are rejecting it', 400)
  const { settings, phone } = await trainingPhone(req)
  const payment = await inTransaction(req, async (tx, lock) => {
    await lock('payments', id)
    const doc = await get(tx, 'payments', id)
    allowed(tx, doc)
    if (doc.status !== 'pending' && !CONFIRMED.includes(doc.status))
      throw new APIError('This payment was already rejected', 409)
    const person = await payer(tx, doc)
    if (!canSend(reason, message, { name: person.name, currency: doc.currency, amount: doc.amount, phone }))
      throw new APIError('Write a message to the student first', 400)
    const wasConfirmed = CONFIRMED.includes(doc.status)
    await set(
      withContext(tx, {
        history: {
          action: `Rejected ${whose(doc)} payment of ${money(doc.currency, doc.amount)}`,
          kind: 'status',
          changes: [{ label: 'Reason', to: reason }],
        },
      }),
      'payments',
      doc.id,
      {
        status: 'rejected',
        rejectionReason: reason,
        rejectionMessage: message,
        rejectedBy: req.user!.id,
        rejectedAt: new Date().toISOString(),
        confirmedBy: null,
        confirmedAt: null,
      },
    )
    const released = wasConfirmed ? await takePlacesBack(tx, doc) : true
    if (doc.application && released) {
      await lock('applications', idOf(doc.application))
      const application = await get(tx, 'applications', idOf(doc.application))
      if (!['rejected', 'cancelled'].includes(application.status))
        await set(tx, 'applications', application.id, {
          status: 'awaiting-payment',
          paymentStatus: 'pending',
          mpesaCode: null,
          mpesaSubmittedAt: null,
          confirmedAt: null,
          confirmedBy: null,
        })
    }
    return doc
  })
  return { success: true, ...(await sendRejection(req, payment, message, settings)) }
}
async function sendRejection(req: PayloadRequest, payment: any, message: string, settings: any) {
  const person = await payer(req, payment)
  const { status } = await sendSafe(
    req,
    person.email,
    paymentRejected(person.reference, message, settings),
    { collection: 'payments', id: payment.id },
    settings,
  )
  const emailFailed = status === 'failed' || status === 'skipped'
  await set(withContext(req, { history: false }), 'payments', payment.id, {
    rejectionEmailFailed: emailFailed,
  })
  return { emailFailed }
}
export const resendRejection = async (req: PayloadRequest, id: string) => {
  const payment = await get(req, 'payments', id)
  allowed(req)
  if (!REJECTED.includes(payment.status) || !payment.rejectionMessage)
    throw new APIError('There is no message to send again', 409)
  const { settings } = await trainingPhone(req)
  const { emailFailed } = await sendRejection(req, payment, payment.rejectionMessage, settings)
  if (emailFailed) throw new APIError('The email still could not be sent. Try again later, or call them.', 409)
  return { success: true }
}

/** PAY-7: back to the list to check. */
export const reopenPayment = async (req: PayloadRequest, id: string) => {
  allowed(req)
  await inTransaction(req, async (tx, lock) => {
    await lock('payments', id)
    const payment = await get(tx, 'payments', id)
    allowed(tx, payment)
    if (!REJECTED.includes(payment.status)) throw new APIError('This payment is not rejected', 409)
    if (await codeTaken(tx, payment.mpesaCode, payment.id))
      throw new APIError('Another payment already uses this code', 409)
    await set(
      withContext(tx, {
        history: {
          action: `Put ${whose(payment)} payment of ${money(payment.currency, payment.amount)} back in the list to check`,
          kind: 'status',
        },
      }),
      'payments',
      payment.id,
      { status: 'pending' },
    )
    if (payment.application) {
      const application = await get(tx, 'applications', idOf(payment.application))
      if (['new', 'reviewing', 'awaiting-payment'].includes(application.status))
        await set(tx, 'applications', application.id, {
          status: 'payment-submitted',
          mpesaCode: payment.mpesaCode,
        })
    }
  })
  return { success: true }
}

/**
 * Money that Tumizi has confirmed itself. It is recorded as confirmed at once.
 * `placed` is false when staff still have to give the place.
 */
export async function confirmOnline(
  req: PayloadRequest,
  applicationId: Id,
  paid: { amount: number; code: string },
) {
  const result = await inTransaction(req, async (tx, lock) => {
    await lock('applications', applicationId)
    const application = await get(tx, 'applications', applicationId)
    const { docs } = await (tx.payload as any).find({
      collection: 'payments',
      where: { mpesaCode: { equals: paid.code } },
      pagination: false,
      depth: 0,
      req: tx,
      overrideAccess: true,
    })
    const known = docs.find((doc: any) => !REJECTED.includes(doc.status))
    // M-Pesa can send its message again. That must not undo what a person decided.
    if (!known && docs.some((doc: any) => idOf(doc.application) === application.id))
      throw new APIError('Staff rejected this payment', 409)
    if (known && idOf(known.application) !== application.id)
      throw new APIError('M-Pesa code already recorded', 409)
    if (known && CONFIRMED.includes(known.status)) return { payment: known, repeat: true }
    const payment = await submitPayment(tx, application, {
      code: paid.code,
      amount: paid.amount,
      currency: 'KES',
      notes: 'Automatically confirmed against Tumizi production payment and receipt.',
    })
    return { ...(await settle(tx, payment, { name: 'M-Pesa' })), repeat: false }
  })
  return { ...(await finish(req, result)), repeat: result.repeat }
}

export const paymentNews = (req: PayloadRequest, payment: any) =>
  notify(req, {
    kind: 'payment',
    section: 'payments',
    text: `${payment.payerName || 'Someone'} paid ${money(payment.currency, payment.amount)} ${paidBy(payment.method)}`,
    detail: payment.mpesaCode ? `Code ${payment.mpesaCode}` : undefined,
    record: { collection: 'payments', id: payment.id },
  })
