import { APIError, type PayloadRequest } from 'payload'
import { can, idOf } from '../access/roles'
import { withContext } from './context'
import {
  addDays,
  copyDates,
  dayEnd,
  dayOf,
  dayStart,
  storeDay,
  weekday,
} from './dates'

export { copyDates }
export type IntakeState = 'draft' | 'open' | 'closed' | 'running' | 'ended'
type IntakeDates = {
  startsAt?: string | null
  endsAt?: string | null
  registrationDeadline?: string | null
}
type IntakeLike = IntakeDates & {
  status?: string | null
  published?: boolean | null
  seatLimit?: number | null
  archivedAt?: string | null
}
/** The enrolments that use up a place. */
export const HOLDS_PLACE = ['confirmed', 'in-progress', 'completed']

/** INT-1 and INT-3: worked out from the dates and places each time, so nothing has to run at night. */
export const intakeState = (
  intake: IntakeLike,
  taken: number,
  now: number = Date.now(),
): IntakeState => {
  if (!intake.status || intake.status === 'draft' || intake.published === false) return 'draft'
  const last = intake.endsAt || intake.startsAt
  if (last && now >= dayEnd(dayOf(last)).getTime()) return 'ended'
  if (intake.startsAt && now >= dayStart(dayOf(intake.startsAt)).getTime()) return 'running'
  if (!['open', 'filling'].includes(intake.status)) return 'closed'
  // The last day to apply counts until midnight in Nairobi.
  if (
    intake.registrationDeadline &&
    now >= dayEnd(dayOf(intake.registrationDeadline)).getTime()
  )
    return 'closed'
  if (intake.seatLimit && taken >= intake.seatLimit) return 'closed'
  return 'open'
}
export const takesApplications = (intake: IntakeLike, taken: number, people = 1, now = Date.now()) =>
  !intake.archivedAt &&
  intakeState(intake, taken, now) === 'open' &&
  (!intake.seatLimit || taken + people <= intake.seatLimit)

export const placesTaken = async (req: PayloadRequest, intake: unknown): Promise<number> =>
  (
    await req.payload.count({
      collection: 'enrollments',
      where: {
        and: [{ intake: { equals: idOf(intake) } }, { status: { in: HOLDS_PLACE } }],
      },
      overrideAccess: true,
      req,
    })
  ).totalDocs

/** Places taken for many classes in one question to the database. */
export const placesByIntake = async (req: PayloadRequest): Promise<Map<string, number>> => {
  const { docs } = await (req.payload as any).find({
    collection: 'enrollments',
    where: { status: { in: HOLDS_PLACE } },
    select: { intake: true },
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  })
  const taken = new Map<string, number>()
  for (const doc of docs) {
    const key = String(idOf(doc.intake))
    taken.set(key, (taken.get(key) || 0) + 1)
  }
  return taken
}

/** INT-4. */
export const dateProblems = (dates: IntakeDates) => {
  const problems: { path: string; message: string }[] = []
  const start = dates.startsAt && dayOf(dates.startsAt)
  if (!start) return problems
  if (dates.endsAt && dayOf(dates.endsAt) < start)
    problems.push({ path: 'endsAt', message: 'The last day can’t be before the first day' })
  if (dates.registrationDeadline && dayOf(dates.registrationDeadline) > start)
    problems.push({
      path: 'registrationDeadline',
      message: 'The last day to apply can’t be after the first day',
    })
  return problems
}
/** INT-2: what is still missing before people can apply. */
export const openingProblems = (intake: any) => {
  const problems: { path: string; message: string }[] = []
  const need = (path: string, message: string) => {
    const value = intake[path]
    if (value == null || value === '' || (Array.isArray(value) && !value.length))
      problems.push({ path, message })
  }
  need('courses', 'Choose a course')
  need('startsAt', 'Enter the first day')
  need('endsAt', 'Enter the last day')
  need('registrationDeadline', 'Enter the last day to apply')
  need('fee', 'Enter the fee')
  need('seatLimit', 'Enter how many people can join')
  return problems
}

const isDay = (value: unknown): value is string =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(`${value}T00:00:00Z`))

/** CLS-1: Monday to Friday, from the first day to the last. */
export const trainingDays = (dates: IntakeDates): string[] => {
  if (!dates.startsAt) return []
  const first = dayOf(dates.startsAt)
  const last = dates.endsAt ? dayOf(dates.endsAt) : first
  const days: string[] = []
  for (let day = first; day <= last && days.length < 1000; day = addDays(day, 1))
    if (!['Saturday', 'Sunday'].includes(weekday(day))) days.push(day)
  // A class held only at a weekend still needs days to mark.
  if (!days.length) for (let day = first; day <= last && days.length < 14; day = addDays(day, 1)) days.push(day)
  return days
}

/** The web address. It is made once and then kept, so shared links go on working. */
export const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '')
export const freeSlug = async (req: PayloadRequest, collection: string, text: string) => {
  const base = slugify(text) || collection
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`
    const { totalDocs } = await req.payload.count({
      collection: collection as 'intakes',
      where: { slug: { equals: slug } },
      overrideAccess: true,
      req,
    })
    if (!totalDocs) return slug
  }
}

const allowed = (req: PayloadRequest) => {
  if (!can(req.user, 'courses'))
    throw new APIError('You don’t have access to this page. Ask a super admin.', 403)
}
const load = (req: PayloadRequest) =>
  (req.payload as any).findByID({
    collection: 'intakes',
    id: String(req.routeParams?.id),
    depth: 0,
    overrideAccess: true,
    req,
  })

/** Opens or closes applications for a class. */
export const setOpen = async (req: PayloadRequest, open: boolean) => {
  allowed(req)
  const intake = await load(req)
  if (open) {
    const problems = [...openingProblems(intake), ...dateProblems(intake)]
    if (problems.length) throw new APIError(problems[0].message, 400)
    if (intake.archivedAt) throw new APIError('Bring this intake back from the archive first.', 400)
    if (!takesApplications({ ...intake, status: 'open', published: true }, await placesTaken(req, intake.id)))
      throw new APIError(
        'This class is full, or its last day to apply has passed. Change that first.',
        400,
      )
  }
  await (req.payload as any).update({
    collection: 'intakes',
    id: intake.id,
    data: open ? { status: 'open', published: true } : { status: 'closed' },
    depth: 0,
    overrideAccess: true,
    req: withContext(req, {
      history: {
        action: `${open ? 'Opened' : 'Closed'} applications for “${intake.name}”`,
        kind: 'status',
      },
    }),
  })
  return { success: true }
}

/** INT-6: a draft with the same course, fee, places and plan. Its dates, code and people are its own. */
export const copyIntake = async (req: PayloadRequest, body: any) => {
  allowed(req)
  const original = await load(req)
  if (!isDay(body.startsAt)) throw new APIError('Enter the first day', 400)
  if (body.startsAt <= dayOf(Date.now()))
    throw new APIError('The first day must be in the future', 400)
  const moved = copyDates(original, body.startsAt)
  const pick = (name: 'endsAt' | 'registrationDeadline', message: string) => {
    const value = body[name] || moved[name]
    if (value && !isDay(value)) throw new APIError(message, 400)
    return value ? storeDay(value) : null
  }
  const dates = {
    startsAt: storeDay(body.startsAt),
    endsAt: pick('endsAt', 'Enter the last day'),
    registrationDeadline: pick('registrationDeadline', 'Enter the last day to apply'),
  }
  const [problem] = dateProblems(dates)
  if (problem) throw new APIError(problem.message, 400)
  const keep = [
    'name',
    'category',
    'venue',
    'partnerLabel',
    'hours',
    'duration',
    'overview',
    'audience',
    'requirements',
    'heroImage',
    'fee',
    'currency',
    'seatLimit',
    'courses',
  ]
  const rows = (name: string, ...keys: string[]) =>
    (original[name] || []).map((item: any) =>
      Object.fromEntries(keys.map((key) => [key, item[key]])),
    )
  const copy = await (req.payload as any).create({
    collection: 'intakes',
    data: {
      ...Object.fromEntries(keep.map((name) => [name, original[name]])),
      ...dates,
      code: typeof body.code === 'string' && body.code.trim() ? body.code.trim().slice(0, 60) : null,
      // Each day keeps its topic. Its date belonged to the old class.
      dailyPlan: rows('dailyPlan', 'day', 'topic'),
      included: rows('included', 'title', 'description'),
      bookingPolicies: rows('bookingPolicies', 'policy'),
      status: 'draft',
      published: true,
    },
    depth: 0,
    overrideAccess: true,
    req: withContext(req, {
      history: { action: `Copied the intake “${original.name}”`, kind: 'create' },
    }),
  })
  return { success: true, id: copy.id }
}
