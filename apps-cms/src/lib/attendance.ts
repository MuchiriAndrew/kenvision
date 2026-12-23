import { APIError, type PayloadRequest } from 'payload'
import { can, idOf } from '../access/roles'
import { NO_ACCESS } from './admissions'
import { withContext } from './context'
import { dayOf } from './dates'
import { record } from './history'
import { HOLDS_PLACE, intakeState, trainingDays } from './intakes'
import { attended, cameEveryDay, type Mark, type Marks } from './marks'

export { attended, cameEveryDay, type Mark, type Marks }
const all = async (req: PayloadRequest, collection: string, where: any, depth = 0) =>
  (
    await (req.payload as any).find({
      collection,
      where,
      pagination: false,
      depth,
      sort: 'createdAt',
      overrideAccess: true,
      req,
    })
  ).docs
export async function marksFor(req: PayloadRequest, intake: unknown): Promise<Marks> {
  const marks: Marks = {}
  for (const row of await all(req, 'attendance', { intake: { equals: intake } }))
    (marks[String(idOf(row.student))] ??= {})[row.day] = row.mark
  return marks
}
const enrolled = (req: PayloadRequest, intake: unknown, depth = 0) =>
  all(
    req,
    'enrollments',
    {
      and: [
        { intake: { equals: intake } },
        { status: { in: HOLDS_PLACE } },
        { archivedAt: { exists: false } },
      ],
    },
    depth,
  )

export async function classList(req: PayloadRequest, id: string) {
  if (!can(req.user, 'courses')) throw new APIError(NO_ACCESS, 403)
  const intake = await (req.payload as any).findByID({
    collection: 'intakes',
    id,
    depth: 0,
    overrideAccess: true,
    req,
  })
  const places = await enrolled(req, intake.id, 1)
  const certificates = await all(req, 'certificates', {
    and: [{ intake: { equals: intake.id } }, { status: { equals: 'valid' } }],
  })
  const issued = new Set(certificates.map((doc: any) => String(idOf(doc.student))))
  return {
    state: intakeState(intake, places.length),
    startsAt: intake.startsAt,
    endsAt: intake.endsAt,
    today: dayOf(Date.now()),
    days: trainingDays(intake),
    marks: await marksFor(req, intake.id),
    canIssue: can(req.user, 'certificates'),
    hasCourse: Boolean(intake.courses?.length),
    students: places
      .filter((place: any) => place.student?.id)
      .map((place: any) => ({
        id: String(place.student.id),
        name: place.student.fullName as string,
        issued: issued.has(String(place.student.id)),
      })),
  }
}

/** Saves the marks that were changed, and works the percentage on each place out again (D16). */
export async function saveMarks(req: PayloadRequest, intake: any, changes: Marks) {
  const cms = req.payload as any
  const days = trainingDays(intake)
  const today = dayOf(Date.now())
  const places = await enrolled(req, intake.id)
  const inClass = new Map<string, any>(places.map((p: any) => [String(idOf(p.student)), p]))
  let count = 0
  const rows = await all(req, 'attendance', { intake: { equals: intake.id } })
  for (const [student, marks] of Object.entries(changes)) {
    if (!inClass.has(student)) throw new APIError('This person has no place in the class', 400)
    for (const [day, mark] of Object.entries(marks || {})) {
      if (!days.includes(day)) throw new APIError('This is not a training day', 400)
      // CLS-3.
      if (day > today) throw new APIError('Future days can’t be marked', 400)
      if (mark !== null && mark !== 'here' && mark !== 'away') throw new APIError('Choose Here or Away', 400)
      const row = rows.find((r: any) => String(idOf(r.student)) === student && r.day === day)
      if ((row?.mark ?? null) === mark) continue
      const base = { collection: 'attendance', overrideAccess: true, req }
      if (!mark) await cms.delete({ ...base, id: row.id })
      else if (row) await cms.update({ ...base, id: row.id, data: { mark } })
      else
        await cms.create({
          ...base,
          data: { intake: intake.id, student: idOf(inClass.get(student).student), day, mark },
        })
      count++
    }
  }
  if (!count) return
  const marks = await marksFor(req, intake.id)
  const ended = intakeState(intake, places.length) === 'ended'
  for (const [student, place] of inClass) {
    const { came, of } = attended(days, marks, student, ended)
    const attendance = of ? Math.round((came / of) * 100) : null
    if (attendance !== (place.attendance ?? null))
      await cms.update({
        collection: 'enrollments',
        id: place.id,
        data: { attendance },
        depth: 0,
        overrideAccess: true,
        req: withContext(req, { history: false }),
      })
  }
  await record(req, {
    action: `Marked attendance for “${intake.name}”`,
    section: 'Intakes',
    record: { collection: 'intakes', id: intake.id, title: intake.name },
    changes: [{ label: 'Marks changed', to: String(count) }],
  })
}
