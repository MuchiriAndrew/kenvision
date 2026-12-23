// @vitest-environment node
import { createLocalReq, getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

/**
 * The rules marked **Test** in docs/cms-redesign/spec/03-rules.md that need a real database.
 * Run them on an empty one that can be thrown away:
 *   DATABASE_URL=…/kv_acceptance TEST_DATABASE_URL=…/kv_acceptance pnpm payload migrate
 *   TEST_DATABASE_URL=…/kv_acceptance pnpm test:int
 */
const url = process.env.TEST_DATABASE_URL
const safe = Boolean(url?.includes('acceptance'))
let cms: any
let config: any
const mail: any[] = []
const people: Record<string, any> = {}
let course: any
let n = 0

const day = (offset: number) => {
  const date = new Date(Date.now() + 3 * 3600_000 + offset * 86400_000).toISOString().slice(0, 10)
  return `${date}T09:00:00.000Z`
}
const call = async (collection: string | null, path: string, who: any, params: any = {}, body: any = {}, method = 'post') => {
  const list = collection ? config.collections.find((c: any) => c.slug === collection).endpoints : config.endpoints
  const endpoint = list.find((e: any) => e.path === path && e.method === method)
  const req: any = await createLocalReq(who ? { user: who } : {}, cms)
  Object.assign(req, { routeParams: params, json: async () => body, query: params })
  const response = await endpoint.handler(req)
  return { status: response.status, body: await response.json() }
}
const as = async (who: any) => ({ req: await createLocalReq({ user: who }, cms), overrideAccess: false })
const get = (collection: string, id: any) => cms.findByID({ collection, id, depth: 0 })
const intakeData = (more = {}) => ({
  courses: [course.id],
  code: `T/${++n}`,
  startsAt: day(20),
  endsAt: day(24),
  registrationDeadline: day(10),
  fee: 40000,
  seatLimit: 10,
  status: 'open',
  published: true,
  ...more,
})
const newIntake = (more = {}) => cms.create({ collection: 'intakes', data: intakeData(more), depth: 0 })
const newStudent = (more = {}) =>
  cms.create({
    collection: 'students',
    data: { fullName: `Student ${++n}`, email: `s${n}@example.invalid`, access: { portalAccess: 'active' }, ...more },
    depth: 0,
  })
const newApplication = (intake: any, more = {}) =>
  cms.create({
    collection: 'applications',
    data: {
      applicantName: `Applicant ${++n}`,
      email: `a${n}@example.invalid`,
      phone: '+254700000000',
      intake: intake.id,
      agreedToPolicies: true,
      ...more,
    },
    depth: 0,
  })
const newPayment = async (more = {}) =>
  cms.create({
    collection: 'payments',
    data: {
      student: (await newStudent()).id,
      intake: (await newIntake()).id,
      amount: 40000,
      currency: 'KES',
      method: 'M-Pesa',
      mpesaCode: `CODE${++n}`,
      paidAt: day(0),
      ...more,
    },
    depth: 0,
  })
const history = async (where: any = {}) =>
  (await cms.find({ collection: 'change-history', where, sort: '-id', pagination: false, depth: 0 })).docs
const about = (collection: string, id: any) =>
  history({ and: [{ recordCollection: { equals: collection } }, { recordId: { equals: String(id) } }] })

describe.skipIf(!safe)('CMS rules', () => {
  beforeAll(async () => {
    process.env.DATABASE_URL = url
    process.env.PAYLOAD_MIGRATING = 'true'
    process.env.RESEND_API_KEY = ''
    config = await (await import('../../src/payload.config')).default
    cms = await getPayload({ config })
    if ((await cms.count({ collection: 'users' })).totalDocs) throw new Error('The test database must be empty')
    cms.sendEmail = async (message: any) => {
      if (String(message.to).includes('broken')) throw new Error('The mailbox does not exist')
      mail.push(message)
      return { messageId: 'test' }
    }
    for (const role of ['super-admin', 'registrar', 'finance', 'editor'])
      people[role] = {
        ...(await cms.create({
          collection: 'users',
          data: { email: `${role}@example.invalid`, password: 'a-long-password-1', role, fullName: `The ${role}` },
        })),
        collection: 'users',
      }
    const picture = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>')
    const photo = await cms.create({
      collection: 'media',
      data: { alt: 'Test photo' },
      file: { name: 'rules.svg', mimetype: 'image/svg+xml', size: picture.length, data: picture },
    })
    course = await cms.create({
      collection: 'courses',
      data: { title: 'Test course', slug: 'test-course', category: 'Automotive', summary: 'About it', image: photo.id },
      depth: 0,
    })
  }, 120_000)
  afterAll(async () => {
    await cms?.destroy()
  })

  describe('Payments', () => {
    it('PAY-1: the server checks a payment again before it is confirmed', async () => {
      const student = (await newStudent()).id
      const noCode = await newPayment({ student, mpesaCode: null })
      const refused = await call('payments', '/:id/confirm', people.finance, { id: noCode.id })
      expect(refused).toMatchObject({ status: 400, body: { error: 'Copy the code or reference from the payment message' } })
      const nothing = await newPayment({ student, amount: 0 })
      expect((await call('payments', '/:id/confirm', people.finance, { id: nothing.id })).status).toBe(400)
      const cash = await newPayment({ student, method: 'Cash', mpesaCode: null })
      expect((await call('payments', '/:id/confirm', people['super-admin'], { id: cash.id })).status).toBe(200)
    })
    it('PAY-2: only a super admin records or confirms cash', async () => {
      const [student, intake] = [await newStudent(), await newIntake()]
      const data = { student: student.id, intake: intake.id, amount: 500, method: 'Cash', paidAt: day(0) }
      await expect(cms.create({ collection: 'payments', data, ...(await as(people.finance)) })).rejects.toThrow(/super admin/i)
      const cash = await cms.create({ collection: 'payments', data, depth: 0, ...(await as(people['super-admin'])) })
      expect((await call('payments', '/:id/confirm', people.finance, { id: cash.id })).status).toBe(403)
      const other = await newPayment()
      await expect(
        cms.update({ collection: 'payments', id: other.id, data: { method: 'Cash' }, ...(await as(people.finance)) }),
      ).rejects.toThrow(/super admin/i)
    })
    it('PAY-3 and PAY-10: it saves who confirmed it, once', async () => {
      const payment = await newPayment()
      const both = await Promise.all([
        call('payments', '/:id/confirm', people.finance, { id: payment.id }),
        call('payments', '/:id/confirm', people['super-admin'], { id: payment.id }),
      ])
      expect(both.map((one) => one.status).sort()).toEqual([200, 409])
      const doc = await get('payments', payment.id)
      expect(doc.status).toBe('confirmed')
      expect([people.finance.id, people['super-admin'].id]).toContain(doc.confirmedBy)
      expect(Date.now() - Date.parse(doc.confirmedAt)).toBeLessThan(60_000)
      const places = await cms.find({ collection: 'enrollments', where: { student: { equals: payment.student } } })
      expect(places.totalDocs).toBe(1)
    })
    it('PAY-3: nobody can send in a confirmed payment', async () => {
      const [student, intake] = [await newStudent(), await newIntake()]
      const doc = await cms.create({
        collection: 'payments',
        data: {
          student: student.id,
          intake: intake.id,
          amount: 5,
          method: 'M-Pesa',
          mpesaCode: 'FORGED1',
          paidAt: day(0),
          status: 'confirmed',
          confirmedBy: people.finance.id,
        },
        depth: 0,
        ...(await as(people.finance)),
      })
      expect(doc.status).toBe('pending')
      expect(doc.confirmedBy ?? null).toBeNull()
    })
    it('PAY-6 and PAY-7: rejecting emails the student, moves the application back and says why', async () => {
      const intake = await newIntake()
      const application = await newApplication(intake)
      const { submitPayment } = await import('../../src/lib/payments')
      const payment = await submitPayment(await createLocalReq({}, cms), application, { code: 'WRONG1' })
      const before = mail.length
      const bad = await call('payments', '/:id/reject', people.finance, { id: payment.id }, { reason: 'Because' })
      expect(bad.status).toBe(400)
      const done = await call(
        'payments',
        '/:id/reject',
        people.finance,
        { id: payment.id },
        { reason: 'Not found in our account', message: 'We could not find it. Please check the code.' },
      )
      expect(done).toMatchObject({ status: 200, body: { emailFailed: false } })
      expect(await get('payments', payment.id)).toMatchObject({ status: 'rejected', rejectionReason: 'Not found in our account' })
      expect(await get('applications', application.id)).toMatchObject({ status: 'awaiting-payment', mpesaCode: null })
      expect(mail.slice(before).map((m) => m.to).flat()).toContain(application.email)
      const [entry] = (await about('payments', payment.id)).filter((e: any) => e.kind === 'status')
      expect(entry.changes).toContainEqual({ label: 'Reason', to: 'Not found in our account' })
      expect((await call('payments', '/:id/reopen', people.finance, { id: payment.id })).status).toBe(200)
      expect((await get('payments', payment.id)).status).toBe('pending')
    })
    it('PAY-7: rejecting a confirmed payment takes the place back', async () => {
      const payment = await newPayment()
      await call('payments', '/:id/confirm', people.finance, { id: payment.id })
      await call(
        'payments',
        '/:id/reject',
        people.finance,
        { id: payment.id },
        { reason: 'Wrong amount', message: 'The amount is different.' },
      )
      const { docs } = await cms.find({ collection: 'enrollments', where: { student: { equals: payment.student } } })
      expect(docs[0].status).toBe('pending-payment')
      expect((await get('students', payment.student)).access.portalAccess).toBe('none')
    })
    it('a code is used once, unless the payment that used it was rejected', async () => {
      const first = await newPayment({ mpesaCode: 'twice1' })
      await expect(newPayment({ mpesaCode: 'TWICE1' })).rejects.toThrow()
      await call(
        'payments',
        '/:id/reject',
        people.finance,
        { id: first.id },
        { reason: 'Code already used', message: 'This code was used before.' },
      )
      expect((await newPayment({ mpesaCode: 'TWICE1' })).id).toBeTruthy()
    })
    it('M-Pesa sending its message again does not undo a rejection', async () => {
      const application = await newApplication(await newIntake())
      const { confirmOnline } = await import('../../src/lib/payments')
      const paid = { amount: 40000, code: 'ONLINE1' }
      const first = await confirmOnline(await createLocalReq({}, cms), application.id, paid)
      expect(first.placed).toBe(true)
      expect((await confirmOnline(await createLocalReq({}, cms), application.id, paid)).repeat).toBe(true)
      const { docs } = await cms.find({ collection: 'payments', where: { mpesaCode: { equals: 'ONLINE1' } } })
      expect(docs).toHaveLength(1)
      await call('payments', '/:id/reject', people.finance, { id: docs[0].id }, { reason: 'Wrong amount', message: 'It is wrong.' })
      await expect(confirmOnline(await createLocalReq({}, cms), application.id, paid)).rejects.toThrow(/rejected/)
    })
  })

  describe('Archive and delete', () => {
    it('PAY-8, CLS-8, BIN-1 and BIN-3: these are never deleted, even by a super admin', async () => {
      const student = await newStudent()
      const intake = await newIntake()
      const page = await cms.create({
        collection: 'content-pages',
        data: { title: 'Test page', slug: `page-${++n}`, _status: 'published' },
      })
      const records: [string, any][] = [
        ['payments', await newPayment()],
        ['certificates', await cms.create({ collection: 'certificates', data: { student: student.id, course: course.id } })],
        ['applications', await newApplication(intake)],
        ['enquiries', await cms.create({ collection: 'enquiries', data: { name: 'V', email: 'v@example.invalid', message: 'Hi' } })],
        ['enrollments', await cms.create({ collection: 'enrollments', data: { student: student.id, intake: intake.id } })],
        ['students', student],
        ['intakes', intake],
        ['courses', course],
        ['content-pages', page],
      ]
      for (const [collection, doc] of records)
        await expect(cms.delete({ collection, id: doc.id, ...(await as(people['super-admin'])) }), collection).rejects.toThrow(
          /not allowed/,
        )
    })
    it('BIN-1: the Home page cannot be archived', async () => {
      const home = await cms.create({ collection: 'content-pages', data: { title: 'Home', slug: 'home', _status: 'published' } })
      expect(await call('content-pages', '/:id/archive', people['super-admin'], { id: home.id })).toMatchObject({ status: 400 })
    })
    it('BIN-4: archiving stops the portal, the website and applications', async () => {
      const student = await newStudent()
      const user = await cms.create({
        collection: 'users',
        data: { email: student.email, password: 'a-long-password-2', role: 'student', student: student.id },
      })
      const { activeStudent } = await import('../../src/access/roles')
      const req = await createLocalReq({ user: { ...user, collection: 'users' } }, cms)
      expect(await activeStudent(req)).toBeTruthy()
      await call('students', '/:id/archive', people.registrar, { id: student.id })
      expect(await activeStudent(req)).toBeNull()

      const intake = await newIntake()
      const anyone = { overrideAccess: false, where: { id: { equals: intake.id } } }
      expect((await cms.find({ collection: 'intakes', ...anyone })).totalDocs).toBe(1)
      await call('intakes', '/:id/archive', people.registrar, { id: intake.id })
      expect((await cms.find({ collection: 'intakes', ...anyone })).totalDocs).toBe(0)
      expect((await get('intakes', intake.id)).state).toBe('closed')

      const page = await cms.create({ collection: 'content-pages', data: { title: 'Gone', slug: `gone-${++n}`, _status: 'published' } })
      const visitor = { collection: 'content-pages', overrideAccess: false, where: { id: { equals: page.id } } }
      expect((await cms.find(visitor)).totalDocs).toBe(1)
      await call('content-pages', '/:id/archive', people.editor, { id: page.id })
      expect((await cms.find(visitor)).totalDocs).toBe(0)
      await call('content-pages', '/:id/unarchive', people.editor, { id: page.id })
      expect((await cms.find(visitor)).totalDocs).toBe(1)
    })
  })

  describe('Applications and students', () => {
    it('APP-1: a place needs a class, agreement and a payment marked Paid', async () => {
      const intake = await newIntake()
      const application = await newApplication(intake)
      const confirm = () => call('applications', '/:id/confirm-place', people.registrar, { id: application.id })
      expect((await confirm()).body.error).toBe('The payment is not confirmed yet')
      await cms.update({ collection: 'applications', id: application.id, data: { paymentStatus: 'paid', agreedToPolicies: false } })
      expect((await confirm()).body.error).toMatch(/not agreed/)
      await cms.update({ collection: 'applications', id: application.id, data: { agreedToPolicies: true } })
      const before = mail.length
      expect((await confirm()).status).toBe(200)
      expect((await get('applications', application.id)).status).toBe('confirmed')
      expect(mail.slice(before).some((m) => m.text.includes('/set-password?token='))).toBe(true)
      expect((await confirm()).status).toBe(409)
    })
    it('PAY-5: a first payment shows in the portal account it opened', async () => {
      const application = await newApplication(await newIntake())
      const { submitPayment } = await import('../../src/lib/payments')
      const payment = await submitPayment(await createLocalReq({}, cms), application, { code: 'FIRST1' })
      expect(payment.student ?? null).toBeNull()
      expect((await call('payments', '/:id/confirm', people.finance, { id: payment.id })).body.placed).toBe(true)
      const { student } = await get('applications', application.id)
      expect(student).toBeTruthy()
      expect((await get('payments', payment.id)).student).toBe(student)
    })
    it('a student staff added gets a sign-in with their place', async () => {
      const payment = await newPayment()
      const before = mail.length
      expect((await call('payments', '/:id/confirm', people.finance, { id: payment.id })).body.placed).toBe(true)
      const student = await get('students', payment.student)
      expect(student.user).toBeTruthy()
      expect(student.access.portalAccess).toBe('active')
      expect(mail.slice(before).some((m) => m.text.includes('/set-password?token='))).toBe(true)

      const other = await newStudent()
      const invite = () => call('students', '/:id/invite', people.registrar, { id: other.id })
      expect((await invite()).status).toBe(409)
      await cms.create({ collection: 'enrollments', data: { student: other.id, intake: (await newIntake()).id, status: 'confirmed' } })
      expect((await invite()).status).toBe(200)
      expect((await get('students', other.id)).user).toBeTruthy()
    })
    it('the last place cannot be given twice', async () => {
      const intake = await newIntake({ seatLimit: 1 })
      const two = await Promise.all([newApplication(intake), newApplication(intake)])
      for (const one of two)
        await cms.update({ collection: 'applications', id: one.id, data: { paymentStatus: 'paid' } })
      const results = await Promise.all(
        two.map((one) => call('applications', '/:id/confirm-place', people.registrar, { id: one.id })),
      )
      expect(results.map((r) => r.status).sort()).toEqual([200, 409])
    })
    it('STU-1: suspending works on the next click', async () => {
      const student = await newStudent()
      const { activeStudent } = await import('../../src/access/roles')
      const req = await createLocalReq({ user: { id: 0, role: 'student', student: student.id, collection: 'users' } as any }, cms)
      expect(await activeStudent(req)).toBeTruthy()
      await call('students', '/:id/access', people.registrar, { id: student.id }, { portalAccess: 'suspended' })
      expect(await activeStudent(req)).toBeNull()
    })
  })

  describe('Needs your attention', () => {
    it('ATT-1 and STAFF-3: an item leaves when its status changes, and people see only their own sections', async () => {
      const { waitingFor } = await import('../../src/lib/waiting')
      const count = async (who: any) => (await waitingFor(await createLocalReq({ user: who }, cms))).counts
      const before = await count(people['super-admin'])
      const enquiry = await cms.create({
        collection: 'enquiries',
        data: { name: 'Visitor', email: 'v2@example.invalid', message: 'Hello' },
      })
      const during = await count(people['super-admin'])
      expect(during.enquiries).toBe(before.enquiries + 1)
      await cms.update({ collection: 'enquiries', id: enquiry.id, data: { status: 'in-progress' }, ...(await as(people.editor)) })
      expect((await count(people['super-admin'])).enquiries).toBe(before.enquiries)
      expect(Object.keys(await count(people.finance)).sort()).toEqual(['applications', 'payments'])
      expect(Object.keys(await count(people.editor))).toEqual(['enquiries'])
    })
  })

  describe('Intakes', () => {
    it('INT-2: the server refuses to open a class with something missing', async () => {
      const intake = await newIntake({ status: 'draft', fee: null })
      expect((await call('intakes', '/:id/open', people.registrar, { id: intake.id })).body.error).toBe('Enter the fee')
      await cms.update({ collection: 'intakes', id: intake.id, data: { fee: 100 } })
      expect((await call('intakes', '/:id/open', people.registrar, { id: intake.id })).status).toBe(200)
      expect((await get('intakes', intake.id)).state).toBe('open')
      expect((await call('intakes', '/:id/close', people.finance, { id: intake.id })).status).toBe(403)
    })
    it('INT-3: a full or late class takes no applications', async () => {
      const full = await newIntake({ seatLimit: 1 })
      await cms.create({ collection: 'enrollments', data: { student: (await newStudent()).id, intake: full.id, status: 'confirmed' } })
      expect((await get('intakes', full.id)).state).toBe('closed')
      const late = await newIntake({ registrationDeadline: day(-1) })
      expect((await get('intakes', late.id)).state).toBe('closed')
    })
    it('INT-4: dates out of order are refused', async () => {
      await expect(newIntake({ endsAt: day(19) })).rejects.toThrow()
      await expect(newIntake({ registrationDeadline: day(21) })).rejects.toThrow()
    })
    it('INT-6 and INT-7: a copy is a draft without the dates, code or people', async () => {
      const intake = await newIntake({ venue: 'Nairobi', dailyPlan: [{ day: 'Day 1', dateLabel: 'Monday', topic: 'Safety' }] })
      await cms.create({ collection: 'enrollments', data: { student: (await newStudent()).id, intake: intake.id, status: 'confirmed' } })
      const copy = (body: any) => call('intakes', '/:id/copy', people.registrar, { id: intake.id }, body)
      expect((await copy({ startsAt: day(-1).slice(0, 10) })).body.error).toBe('The first day must be in the future')
      const made = await copy({ startsAt: day(50).slice(0, 10) })
      expect(made.status).toBe(200)
      const doc = await get('intakes', made.body.id)
      expect(doc).toMatchObject({ state: 'draft', seatsTaken: 0, fee: 40000, seatLimit: 10, venue: 'Nairobi' })
      expect(doc.code ?? null).toBeNull()
      expect(doc.dailyPlan[0]).toMatchObject({ day: 'Day 1', topic: 'Safety' })
      expect(doc.dailyPlan[0].dateLabel ?? null).toBeNull()
      expect([doc.endsAt.slice(0, 10), doc.registrationDeadline.slice(0, 10)]).toEqual([day(54).slice(0, 10), day(40).slice(0, 10)])
    })
  })

  describe('Attendance and certificates', () => {
    it('CLS-2, CLS-3: here, away and not marked are saved apart, and never for the future', async () => {
      const intake = await newIntake({ startsAt: day(-7), endsAt: day(7), registrationDeadline: day(-10) })
      const [one, two, three] = [await newStudent(), await newStudent(), await newStudent()]
      for (const s of [one, two, three])
        await cms.create({ collection: 'enrollments', data: { student: s.id, intake: intake.id, status: 'confirmed' } })
      const list = async () => (await call('intakes', '/:id/class-list', people.registrar, { id: intake.id }, {}, 'get')).body
      const { days, today } = await list()
      const mark = async (attendanceMarks: any) =>
        cms.update({ collection: 'intakes', id: intake.id, data: { attendanceMarks }, ...(await as(people.registrar)) })
      await mark({ [one.id]: { [days[0]]: 'here' }, [two.id]: { [days[0]]: 'away' } })
      expect((await list()).marks).toEqual({ [one.id]: { [days[0]]: 'here' }, [two.id]: { [days[0]]: 'away' } })
      await mark({ [two.id]: { [days[0]]: null } })
      expect((await list()).marks[two.id]).toBeUndefined()
      const future = days.find((d: string) => d > today)
      await expect(mark({ [one.id]: { [future]: 'here' } })).rejects.toThrow(/Future/)
      const early = await call('intakes', '/:id/issue-certificates', people.registrar, { id: intake.id }, { students: [one.id] })
      expect(early.status).toBe(409)
    })
    it('CLS-6, CLS-7 and CLS-8: one certificate each, with its own code, that a visitor can check', async () => {
      const intake = await newIntake({ startsAt: day(-14), endsAt: day(-10), registrationDeadline: day(-20) })
      const [one, two] = [await newStudent(), await newStudent()]
      for (const s of [one, two])
        await cms.create({ collection: 'enrollments', data: { student: s.id, intake: intake.id, status: 'confirmed' } })
      const issue = (students: any[]) =>
        call('intakes', '/:id/issue-certificates', people.registrar, { id: intake.id }, { students })
      const before = mail.length
      expect((await issue([one.id, two.id])).body).toMatchObject({ issued: 2, failed: 0 })
      expect(mail.length).toBe(before + 2)
      // Asking again makes nothing new.
      expect((await issue([one.id])).body.issued).toBe(0)
      const { docs } = await cms.find({ collection: 'certificates', where: { intake: { equals: intake.id } }, depth: 0 })
      expect(new Set(docs.map((d: any) => d.code)).size).toBe(2)
      expect(docs.every((d: any) => d.certificateFile)).toBe(true)
      const list = await call('intakes', '/:id/class-list', people.registrar, { id: intake.id }, {}, 'get')
      expect(list.body.students.every((s: any) => s.issued)).toBe(true)
      const verify = () => call('certificates', '/verify', null, { code: docs[0].code }, {}, 'get')
      expect((await verify()).body.status).toBe('valid')
      await cms.update({ collection: 'certificates', id: docs[0].id, data: { status: 'revoked' }, ...(await as(people.registrar)) })
      expect((await verify()).body.status).not.toBe('valid')
    })
  })

  describe('Staff access', () => {
    it('STAFF-3: the server refuses sections a person cannot open', async () => {
      const closed: Record<string, string[]> = {
        registrar: ['payments'],
        finance: ['enquiries', 'certificates', 'announcements', 'course-resources'],
        editor: ['applications', 'payments', 'students', 'certificates', 'enrollments'],
      }
      for (const [role, list] of Object.entries(closed))
        for (const collection of list)
          await expect(cms.find({ collection, ...(await as(people[role])) }), `${role} ${collection}`).rejects.toThrow(/not allowed/)
      await expect(
        cms.update({ collection: 'courses', id: course.id, data: { title: 'Mine' }, ...(await as(people.finance)) }),
      ).rejects.toThrow(/not allowed/)
    })
    it('STAFF-4: settings, staff and history are for super admins', async () => {
      for (const role of ['registrar', 'finance', 'editor']) {
        await expect(
          cms.updateGlobal({ slug: 'site-settings', data: { brandName: 'X' }, ...(await as(people[role])) }),
        ).rejects.toThrow(/not allowed/)
        await expect(cms.find({ collection: 'change-history', ...(await as(people[role])) })).rejects.toThrow(/not allowed/)
        const refused = await call(null, '/staff/invite', people[role], {}, { fullName: 'A', email: 'a@b.co', role: 'editor' })
        expect(refused.status).toBe(403)
        await cms
          .update({ collection: 'users', id: people[role].id, data: { role: 'super-admin' }, ...(await as(people[role])) })
          .catch(() => null)
        expect((await get('users', people[role].id)).role).toBe(role)
      }
    })
    it('STAFF-5: an invitation works once, for seven days', async () => {
      const boss = people['super-admin']
      const invite = (body: any) => call(null, '/staff/invite', boss, {}, body)
      expect((await invite({ fullName: '', email: 'new@example.invalid', role: 'editor' })).status).toBe(400)
      expect((await invite({ fullName: 'New', email: 'finance@example.invalid', role: 'editor' })).status).toBe(409)
      expect((await invite({ fullName: 'New', email: 'new@example.invalid', role: 'boss' })).status).toBe(400)
      const linkIn = () => /token=([a-f0-9]{64})/.exec(mail.at(-1).text)![1]
      const sent = await invite({ fullName: 'New Person', email: 'new@example.invalid', role: 'editor' })
      expect(sent.status).toBe(200)
      const first = linkIn()
      expect((await invite({ fullName: 'New', email: 'new@example.invalid', role: 'editor' })).status).toBe(409)
      await call(null, '/staff/invitations/:id/resend', boss, { id: sent.body.id })
      const second = linkIn()
      const join = (token: string) => call(null, '/staff/join', null, {}, { token, password: 'a-long-password-3' })
      expect((await join(first)).status).toBe(410)
      const week = Date.parse((await get('staff-invitations', sent.body.id)).expiresAt) - Date.now()
      expect(Math.round(week / 86400_000)).toBe(7)
      await cms.update({ collection: 'staff-invitations', id: sent.body.id, data: { expiresAt: day(-1) } })
      expect((await join(second)).status).toBe(410)
      await cms.update({ collection: 'staff-invitations', id: sent.body.id, data: { expiresAt: day(1) } })
      expect((await join(second)).status).toBe(200)
      expect((await join(second)).status).toBe(410)
      const other = await invite({ fullName: 'Other', email: 'other@example.invalid', role: 'finance' })
      const cancelled = linkIn()
      await call(null, '/staff/invitations/:id/cancel', boss, { id: other.body.id })
      expect((await join(cancelled)).status).toBe(410)
    })
    it('STAFF-6: removing someone signs them out, and one super admin always stays', async () => {
      const boss = people['super-admin']
      const { docs } = await cms.find({ collection: 'users', where: { email: { equals: 'new@example.invalid' } } })
      const login = () => cms.login({ collection: 'users', data: { email: 'new@example.invalid', password: 'a-long-password-3' } })
      await login()
      expect((await call(null, '/staff/:id/remove', boss, { id: docs[0].id })).status).toBe(200)
      const gone = await cms.findByID({ collection: 'users', id: docs[0].id, showHiddenFields: true })
      expect(gone.removedAt).toBeTruthy()
      expect(gone.sessions || []).toEqual([])
      await expect(login()).rejects.toThrow()
      expect((await call(null, '/staff/:id/remove', boss, { id: boss.id })).status).toBe(409)
      expect((await call(null, '/staff/:id/access', boss, { id: boss.id }, { role: 'editor' })).status).toBe(409)
      expect((await about('users', docs[0].id)).length).toBeGreaterThan(1)
    })
  })

  describe('Change history', () => {
    it('LOG-1: says what, who and the old and new values', async () => {
      const intake = await newIntake()
      await cms.update({ collection: 'intakes', id: intake.id, data: { fee: 42000 }, ...(await as(people.registrar)) })
      const [entry] = await about('intakes', intake.id)
      expect(entry).toMatchObject({ kind: 'change', section: 'Intakes', who: people.registrar.id, whoName: 'The registrar' })
      expect(entry.changes).toEqual([{ label: 'Fee', from: '40,000', to: '42,000' }])
      const kinds = new Set((await history()).map((e: any) => e.kind))
      expect([...kinds].sort()).toEqual(['access', 'archive', 'change', 'create', 'email', 'invitation', 'status'])
      const quote = await cms.create({ collection: 'testimonials', data: { person: 'P', quote: 'Q' } })
      await cms.delete({ collection: 'testimonials', id: quote.id, ...(await as(people.editor)) })
      expect((await about('testimonials', quote.id))[0].kind).toBe('delete')
    })
    it('LOG-2: nobody can change or delete it', async () => {
      const [entry] = await history()
      const options = await as(people['super-admin'])
      await expect(cms.update({ collection: 'change-history', id: entry.id, data: { action: 'x' }, ...options })).rejects.toThrow()
      await expect(cms.delete({ collection: 'change-history', id: entry.id, ...options })).rejects.toThrow()
      await expect(cms.create({ collection: 'change-history', data: { ...entry }, ...options })).rejects.toThrow()
      // Not even the server's own code.
      await expect(cms.delete({ collection: 'change-history', id: entry.id })).rejects.toThrow()
    })
    it('LOG-3: passwords, tokens and codes from links are never in it', async () => {
      const all = JSON.stringify(await history())
      const tokens = mail.flatMap((m) => [...String(m.text).matchAll(/token=([\w-]+)/g)].map((t) => t[1]))
      expect(tokens.length).toBeGreaterThan(3)
      for (const secret of ['a-long-password', ...tokens]) expect(all).not.toContain(secret)
    })
  })

  describe('Found in the review of 23 December 2026', () => {
    const paidPlace = async () => {
      const payment = await newPayment()
      await call('payments', '/:id/confirm', people.finance, { id: payment.id })
      return { payment: await get('payments', payment.id), student: await get('students', payment.student) }
    }
    it('STU-1: paying for another class does not let a suspended student back in', async () => {
      const student = await newStudent({ status: 'suspended', access: { portalAccess: 'suspended' } })
      const application = await newApplication(await newIntake(), { email: student.email })
      await cms.update({ collection: 'applications', id: application.id, data: { paymentStatus: 'paid' } })
      expect((await call('applications', '/:id/confirm-place', people['super-admin'], { id: application.id })).status).toBe(200)
      expect(await get('students', student.id)).toMatchObject({ status: 'suspended', access: { portalAccess: 'suspended' } })
    })
    it('correcting a student’s email moves their sign-in with it', async () => {
      const { student } = await paidPlace()
      const email = `fixed${++n}@example.invalid`
      await cms.update({ collection: 'students', id: student.id, data: { email }, ...(await as(people.registrar)) })
      expect((await get('users', student.user)).email).toBe(email)
      const before = mail.length
      expect((await call('students', '/:id/invite', people.registrar, { id: student.id })).body.emailFailed).toBe(false)
      expect(mail[before].html).not.toMatch(/token=(null|undefined)/)
      await expect(
        cms.update({ collection: 'students', id: student.id, data: { email: 'finance@example.invalid' }, ...(await as(people.registrar)) }),
      ).rejects.toThrow()
    })
    it('PAY-2: cash cannot be accepted on the application either', async () => {
      const application = await newApplication(await newIntake())
      await cms.update({ collection: 'applications', id: application.id, data: { paymentMethod: 'Cash at the office' } })
      const pay = async (who: any) =>
        cms.update({ collection: 'applications', id: application.id, data: { paymentStatus: 'paid' }, ...(await as(who)) })
      await expect(pay(people.finance)).rejects.toThrow()
      expect((await get('applications', application.id)).paymentStatus).toBe('pending')
      expect((await pay(people['super-admin'])).paymentStatus).toBe('paid')
    })
    it('D5: rejecting a payment takes the place back after a move to another class', async () => {
      const intake = await newIntake()
      const application = await newApplication(intake)
      await call('applications', '/:reference/mpesa', null, { reference: application.reference }, { email: application.email, mpesaCode: `MOVE${++n}00` })
      const [payment] = (await cms.find({ collection: 'payments', where: { application: { equals: application.id } }, depth: 0 })).docs
      await call('payments', '/:id/confirm', people.finance, { id: payment.id })
      const [place] = (await cms.find({ collection: 'enrollments', where: { application: { equals: application.id } }, depth: 0 })).docs
      await cms.update({ collection: 'enrollments', id: place.id, data: { intake: (await newIntake()).id } })
      await call('payments', '/:id/reject', people.finance, { id: payment.id }, { reason: 'Wrong amount', message: 'Please call us.' })
      expect((await get('enrollments', place.id)).status).toBe('pending-payment')
    })
    it('one student has one place in a class', async () => {
      const [student, intake] = [await newStudent(), await newIntake()]
      const data = { student: student.id, intake: intake.id, status: 'confirmed' }
      const first = await cms.create({ collection: 'enrollments', data, depth: 0 })
      await expect(cms.create({ collection: 'enrollments', data })).rejects.toThrow()
      expect((await cms.update({ collection: 'enrollments', id: first.id, data: { trainer: 'A trainer' } })).trainer).toBe('A trainer')
    })
    it('a corrected certificate gets a new file, and a file staff chose is kept', async () => {
      const [one, two] = [await newStudent(), await newStudent()]
      const doc = await cms.create({
        collection: 'certificates',
        data: { student: one.id, course: course.id, issuedAt: day(0) },
        depth: 0,
        req: await createLocalReq({ user: people.registrar }, cms),
      })
      const file = (await get('certificates', doc.id)).certificateFile
      await cms.update({ collection: 'certificates', id: doc.id, data: { student: two.id } })
      const now = (await get('certificates', doc.id)).certificateFile
      expect(now).toBeTruthy()
      expect(now).not.toBe(file)
      const pdf = Buffer.from('%PDF-1.4 test')
      const own = await cms.create({
        collection: 'files',
        data: { title: 'Our own design', purpose: 'resource' },
        file: { data: pdf, mimetype: 'application/pdf', name: 'own.pdf', size: pdf.length },
        depth: 0,
      })
      await cms.update({ collection: 'certificates', id: doc.id, data: { certificateFile: own.id }, ...(await as(people.registrar)) })
      await cms.update({ collection: 'certificates', id: doc.id, data: { issuedAt: day(-1) }, ...(await as(people.registrar)) })
      expect((await get('certificates', doc.id)).certificateFile).toBe(own.id)
      expect((await get('files', own.id)).purpose).toBe('certificate')
      // Choosing somebody else's private file as a receipt must not open it.
      const payment = await newPayment()
      await expect(
        cms.update({ collection: 'payments', id: payment.id, data: { receiptFile: own.id }, ...(await as(people.finance)) }),
      ).rejects.toThrow()
      expect((await get('files', own.id)).purpose).toBe('certificate')
    })
    it('D6: staff who only look students up do not see their changes', async () => {
      const { student } = await paidPlace()
      const see = (who: any) => call(null, '/record-history/:collection/:id', who, { collection: 'students', id: student.id }, {}, 'get')
      expect((await see(people.finance)).status).toBe(403)
      expect((await see(people.registrar)).status).toBe(200)
    })
    it('a mistake in an article address says what to do', async () => {
      const error = await cms
        .create({ collection: 'legacy-content', data: { title: 'Test', path: 'no-slash', sourceKey: `t${++n}` } })
        .catch((e: any) => e)
      expect(error.data?.errors?.[0]).toMatchObject({ path: 'path' })
    })
  })

  it('REP-1 and STAFF-3: reports need the Reports section', async () => {
    const endpoint = config.endpoints.find((e: any) => e.path === '/reports/download')
    const ask = async (who: any) => {
      const req: any = await createLocalReq({ user: who }, cms)
      Object.assign(req, { query: { tab: 'income', period: '1' }, searchParams: new URLSearchParams('tab=income&period=1') })
      try {
        return (await endpoint.handler(req)).status
      } catch (error: any) {
        return error.status
      }
    }
    expect(await ask(people.finance)).toBe(200)
    expect(await ask(people.editor)).toBe(403)
  })
})
