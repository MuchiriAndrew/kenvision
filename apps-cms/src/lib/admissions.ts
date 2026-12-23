import { randomBytes, randomUUID } from 'node:crypto'
import { APIError, type PayloadRequest } from 'payload'
import { can, idOf } from '../access/roles'
import { inTransaction, withContext } from './context'
import { emailSettings, sendSafe } from './email/send'
import { paymentConfirmed } from './email/templates'
import { HOLDS_PLACE, placesTaken } from './intakes'
import { notify } from './notify'

export const NO_ACCESS = 'You don’t have access to this page. Ask a super admin.'
type Person = { fullName: string; email: string; phone?: string | null }

/** Emails a student the link that sets their portal password. */
export const sendInvite = async (
  req: PayloadRequest,
  student: any,
  intake?: any,
  record?: { collection: string; id: string | number },
) => {
  const cms = req.payload as any
  try {
    const token = await cms.forgotPassword({
      collection: 'users',
      data: { email: student.email },
      disableEmail: true,
      req,
    })
    // No account uses this email, so a link would lead nowhere.
    if (!token) throw new Error('No account')
    const settings = await emailSettings(req)
    return await sendSafe(
      req,
      student.email,
      paymentConfirmed(student, token, intake, settings),
      record,
      settings,
    )
  } catch {
    req.payload.logger.error({ msg: 'Student invitation token could not be generated' })
    if (record)
      await sendSafe(req, [], { subject: 'Student account invitation', html: '', text: '' }, record)
    return { status: 'failed' }
  }
}

/** Everyone an application books a place for. The contact person counts as one of them. */
export const peopleOn = (application: any): Person[] => [
  ...new Map<string, Person>(
    [
      {
        fullName: application.applicantName,
        email: application.email,
        phone: application.phone,
      },
      ...(application.trainees || []).map(({ fullName, email, phone }: Person) => ({
        fullName,
        email,
        phone,
      })),
    ].map((person) => [person.email.toLowerCase(), person]),
  ).values(),
]

/** Why the people on an application cannot have their places yet, or nothing when they can. */
export const placeProblem = (application: any, intake: any, taken: number, held = 0) => {
  if (!intake) return 'Choose a class'
  if (!application.agreedToPolicies) return 'The student has not agreed to the booking policies'
  const people = peopleOn(application)
  if (people.length < Number(application.traineeCount || 1))
    return `This booking is for ${application.traineeCount} people. Add everyone’s name and email under People attending`
  if (intake.seatLimit && taken - held + people.length > intake.seatLimit)
    return 'This class is full'
  return undefined
}

/** The sign-in a student needs for the portal. Runs inside a transaction, and does nothing if they have one. */
export async function openAccount(tx: PayloadRequest, student: any) {
  const cms = tx.payload as any
  const quiet = withContext(tx, { history: false, skipEmail: true })
  const email = student.email.toLowerCase()
  const users = await cms.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
    depth: 0,
    req: tx,
    overrideAccess: true,
  })
  let user = users.docs[0]
  if (user && user.role !== 'student')
    throw new APIError(`${email} belongs to a staff account. Use another email for the student.`, 409)
  if (!user)
    user = await cms.create({
      collection: 'users',
      data: {
        email,
        fullName: student.fullName,
        role: 'student',
        student: student.id,
        password: randomBytes(32).toString('hex'),
      },
      req: quiet,
      overrideAccess: true,
    })
  if (idOf(student.user) !== user.id)
    await cms.update({
      collection: 'students',
      id: student.id,
      data: { user: user.id },
      req: quiet,
      overrideAccess: true,
    })
}

/** Gives everyone on the application a student record, a portal account and a place. Runs inside a transaction. */
async function givePlaces(tx: PayloadRequest, application: any, intake: any) {
  const cms = tx.payload as any
  const settling = withContext(tx, { settling: true })
  const ids: (string | number)[] = []
  for (const person of peopleOn(application)) {
    const email = person.email.toLowerCase()
    const found = await cms.find({
      collection: 'students',
      where: { email: { equals: email } },
      limit: 1,
      depth: 0,
      req: tx,
      overrideAccess: true,
    })
    const old = found.docs[0]
    const data = {
      ...person,
      email,
      phone: person.phone || old?.phone,
      organization: application.organization || old?.organization,
      country: application.country || old?.country,
      studentNumber:
        old?.studentNumber ||
        `KV-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`,
      status: old?.status === 'suspended' ? 'suspended' : 'active',
      archivedAt: null,
      access: {
        ...old?.access,
        // Someone staff suspended stays out until staff let them back in.
        portalAccess: old?.access?.portalAccess === 'suspended' ? 'suspended' : 'active',
        courses: [
          ...new Set([
            ...(old?.access?.courses || []).map(idOf),
            ...(intake.courses || []).map(idOf),
          ]),
        ],
        canBookClasses: true,
        canDownloadCertificates: true,
      },
    }
    const student = old
      ? await cms.update({
          collection: 'students',
          id: old.id,
          data,
          depth: 0,
          req: settling,
          overrideAccess: true,
        })
      : await cms.create({ collection: 'students', data, depth: 0, req: settling, overrideAccess: true })
    ids.push(student.id)
    const place = await cms.find({
      collection: 'enrollments',
      where: { and: [{ student: { equals: student.id } }, { intake: { equals: intake.id } }] },
      limit: 1,
      depth: 0,
      req: tx,
      overrideAccess: true,
    })
    if (!place.docs[0])
      await cms.create({
        collection: 'enrollments',
        data: {
          student: student.id,
          intake: intake.id,
          status: 'confirmed',
          source: 'application',
          application: application.id,
        },
        req: settling,
        overrideAccess: true,
      })
    else if (['pending-payment', 'cancelled'].includes(place.docs[0].status))
      await cms.update({
        collection: 'enrollments',
        id: place.docs[0].id,
        data: { status: 'confirmed', application: application.id, archivedAt: null },
        req: settling,
        overrideAccess: true,
      })
    await openAccount(tx, student)
  }
  return ids
}

/** For a student staff enrolled by hand: their first sign-in. It needs a place in a class, the same as any other. */
export const firstAccount = (req: PayloadRequest, student: any) =>
  inTransaction(req, async (tx) => {
    const cms = tx.payload as any
    const { docs } = await cms.find({
      collection: 'enrollments',
      where: { and: [{ student: { equals: student.id } }, { status: { in: HOLDS_PLACE } }] },
      pagination: false,
      depth: 1,
      req: tx,
      overrideAccess: true,
    })
    if (!docs.length) throw new APIError('They get a sign-in when their place in a class is confirmed', 409)
    await openAccount(tx, student)
    const courses = [...(student.access?.courses || []), ...docs.flatMap((place: any) => place.intake?.courses || [])]
    await cms.update({
      collection: 'students',
      id: student.id,
      data: {
        access: {
          ...student.access,
          portalAccess: 'active',
          canBookClasses: true,
          canDownloadCertificates: true,
          courses: [...new Set(courses.map(idOf))],
        },
      },
      depth: 0,
      req: tx,
      overrideAccess: true,
    })
  })

/** Tells staff once, when the last place in a class goes. */
export async function noteIfFull(req: PayloadRequest, intake: any, before: number) {
  if (!intake.seatLimit || before >= intake.seatLimit) return
  const taken = await placesTaken(req, intake.id)
  if (taken >= intake.seatLimit)
    await notify(req, {
      kind: 'intake-full',
      section: 'courses',
      text: `${intake.name} is full`,
      detail: `${taken} of ${intake.seatLimit} places taken`,
      record: { collection: 'intakes', id: intake.id },
    })
}

type Placed = { ids: (string | number)[]; intake: any; before: number; application: any }
/**
 * APP-1: a place needs a class, agreement to the policies and a payment marked Paid.
 * The application and the class are locked, so the last place cannot be given twice.
 */
export async function placeApplication(
  tx: PayloadRequest,
  lock: (table: string, id: unknown) => Promise<void>,
  applicationId: string | number,
): Promise<Placed> {
  const cms = tx.payload as any
  await lock('applications', applicationId)
  const application = await cms.findByID({
    collection: 'applications',
    id: applicationId,
    depth: 0,
    req: tx,
    overrideAccess: true,
  })
  if (application.status === 'confirmed') throw new APIError('This place is already confirmed', 409)
  if (application.paymentStatus !== 'paid') throw new APIError('The payment is not confirmed yet', 400)
  if (!application.intake) throw new APIError('Choose a class', 400)
  await lock('intakes', idOf(application.intake))
  const intake = await cms.findByID({
    collection: 'intakes',
    id: idOf(application.intake),
    depth: 0,
    req: tx,
    overrideAccess: true,
  })
  const before = await placesTaken(tx, intake.id)
  // People on this application who already hold a place in the class do not need a second one.
  const held = await cms.find({
    collection: 'enrollments',
    where: {
      and: [
        { intake: { equals: intake.id } },
        { status: { in: ['confirmed', 'in-progress', 'completed'] } },
        { 'student.email': { in: peopleOn(application).map((p) => p.email.toLowerCase()) } },
      ],
    },
    pagination: false,
    depth: 0,
    req: tx,
    overrideAccess: true,
  })
  const problem = placeProblem(application, intake, before, held.docs.length)
  if (problem) throw new APIError(problem, 409)
  const ids = await givePlaces(tx, application, intake)
  await cms.update({
    collection: 'applications',
    id: application.id,
    data: {
      status: 'confirmed',
      student: ids[0],
      confirmedAt: new Date().toISOString(),
      confirmedBy: can(tx.user, 'applications', 'payments') ? tx.user?.id : undefined,
    },
    req: withContext(tx, {
      settling: true,
      history: {
        action: `Confirmed ${application.applicantName}’s place in “${intake.name}”`,
        kind: 'status',
        ...(tx.user ? {} : { who: 'M-Pesa' }),
      },
    }),
    overrideAccess: true,
  })
  // They had no student record when they paid. Now they do, so the payment shows in their portal.
  await cms.update({
    collection: 'payments',
    where: { and: [{ application: { equals: application.id } }, { student: { exists: false } }] },
    data: { student: ids[0] },
    depth: 0,
    req: withContext(tx, { settling: true, history: false }),
    overrideAccess: true,
  })
  return { ids, intake, before, application }
}
/** After the places are saved: the password emails, and the note to staff when the class is full. */
export async function welcome(req: PayloadRequest, placed: Placed) {
  const results = []
  for (const person of peopleOn(placed.application))
    results.push(
      await sendInvite(req, person, placed.intake, {
        collection: 'applications',
        id: placed.application.id,
      }),
    )
  await noteIfFull(req, placed.intake, placed.before)
  return results.some((result) => result.status === 'failed')
}
export const confirmPlace = async (req: PayloadRequest, id: string) => {
  if (!can(req.user, 'applications')) throw new APIError(NO_ACCESS, 403)
  const placed = await inTransaction(req, (tx, lock) => placeApplication(tx, lock, id))
  const emailFailed = await welcome(req, placed)
  return { success: true, emailFailed }
}
