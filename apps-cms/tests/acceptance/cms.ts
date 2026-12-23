import 'dotenv/config'
import assert from 'node:assert/strict'
import { getPayload, createLocalReq } from 'payload'
if (!process.env.TEST_DATABASE_URL || !process.env.TEST_DATABASE_URL.includes('acceptance'))
  throw new Error(
    'Set TEST_DATABASE_URL to a disposable acceptance database; never use production.',
  )
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL
const { default: config } = await import('../../src/payload.config')
import { confirmPayment, submitPayment } from '../../src/lib/payments'
const cms: any = await getPayload({ config })
if ((await cms.count({ collection: 'users' })).totalDocs)
  throw new Error('Acceptance database must be empty')
const admin = await cms.create({
  collection: 'users',
  data: {
    email: 'admin@example.invalid',
    password: 'UniqueAdminPass123',
    role: 'super-admin',
    fullName: 'Test Admin',
  },
  overrideAccess: true,
})
const req = await createLocalReq({ user: admin }, cms)
const media = await cms.create({
  collection: 'media',
  data: { alt: 'Test image' },
  file: {
    name: 'test.svg',
    mimetype: 'image/svg+xml',
    size: 99,
    data: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>',
    ),
  },
})
const course = await cms.create({
  collection: 'courses',
  data: {
    title: 'Acceptance course',
    slug: 'acceptance',
    category: 'Automotive',
    summary: 'Acceptance course',
    image: media.id,
  },
})
const intake = await cms.create({
  collection: 'intakes',
  data: {
    name: 'Acceptance intake',
    code: 'TEST/01',
    startsAt: '2099-01-05',
    endsAt: '2099-01-09',
    registrationDeadline: '2099-01-01',
    courses: [course.id],
    fee: 100,
    seatLimit: 5,
    status: 'open',
  },
})
const application = await cms.create({
  collection: 'applications',
  data: {
    applicantName: 'Test Student',
    email: 'student@example.invalid',
    phone: '+254700000000',
    intake: intake.id,
    agreedToPolicies: true,
    status: 'payment-submitted',
  },
})
const payment = await submitPayment(req, application, { code: 'ACCEPTANCE01' })
// PAY-10: two people pressing Confirm at once. One does it and the other is told so.
const both = await Promise.allSettled([
  confirmPayment(req, String(payment.id)),
  confirmPayment(req, String(payment.id)),
])
assert.deepEqual(both.map((one) => one.status).sort(), ['fulfilled', 'rejected'])
await assert.rejects(() => confirmPayment(req, String(payment.id)), /already confirmed/)
assert.equal((await cms.count({ collection: 'payments' })).totalDocs, 1)
assert.equal((await cms.count({ collection: 'enrollments' })).totalDocs, 1)
const students = await cms.find({ collection: 'students' })
const student = students.docs[0]
assert.equal(student.access.portalAccess, 'active')
assert.deepEqual(
  student.access.courses.map((c: any) => (typeof c === 'object' ? c.id : c)),
  [course.id],
)
const otherStudent = await cms.create({
  collection: 'students',
  data: {
    fullName: 'Other Student',
    email: 'other@example.invalid',
    access: { portalAccess: 'active' },
  },
})
assert.equal(
  (
    await cms.find({
      collection: 'students',
      where: { id: { equals: otherStudent.id } },
      req: await createLocalReq(
        {
          user: (await cms.find({ collection: 'users', where: { role: { equals: 'student' } } }))
            .docs[0],
        },
        cms,
      ),
      overrideAccess: false,
    })
  ).docs.length,
  0,
)
const users = await cms.find({ collection: 'users', where: { role: { equals: 'student' } } })
const studentReq = await createLocalReq({ user: users.docs[0] }, cms)
const denied = await cms.find({
  collection: 'students',
  where: { id: { not_equals: student.id } },
  req: studentReq,
  overrideAccess: false,
})
assert.equal(denied.docs.length, 0)
const cfg = await config
const usersConfig = cfg.collections.find((c: any) => c.slug === 'users')
assert.equal(await usersConfig!.access.admin({ req: studentReq }), false)
const privateFile = await cms.create({
  collection: 'files',
  data: { title: 'Private resource' },
  file: {
    name: 'course.txt',
    mimetype: 'text/plain',
    size: 13,
    data: Buffer.from('private bytes'),
  },
})
const resource = await cms.create({
  collection: 'course-resources',
  data: { title: 'Test resource', course: course.id, file: privateFile.id, published: true },
})
const { Files } = await import('../../src/collections/Files')
const download = (Files.endpoints as any[]).find((e: any) => e.path === '/:id/download')!.handler
const fileReq = await createLocalReq({ user: users.docs[0] }, cms)
fileReq.routeParams = { id: String(privateFile.id) }
const downloadResponse = await download(fileReq)
assert.equal(downloadResponse.status, 200)
assert.equal(await downloadResponse.text(), 'private bytes')
const anon = await createLocalReq({}, cms)
anon.routeParams = { id: String(privateFile.id) }
assert.equal((await download(anon)).status, 401)
const stranger = await cms.create({
  collection: 'users',
  data: {
    email: 'stranger@example.invalid',
    password: 'StrangerPass123',
    role: 'student',
    student: otherStudent.id,
  },
})
const strangerReq = await createLocalReq({ user: stranger }, cms)
strangerReq.routeParams = { id: String(privateFile.id) }
assert.equal((await download(strangerReq)).status, 403)
await assert.rejects(
  () => cms.find({ collection: 'files', req: fileReq, overrideAccess: false }),
  /not allowed/,
)
const certificateFile = await cms.create({
  collection: 'files',
  data: { title: 'Certificate file' },
  file: {
    name: 'certificate.pdf',
    mimetype: 'application/pdf',
    size: 8,
    data: Buffer.from('%PDFtest'),
  },
})
await cms.create({
  collection: 'certificates',
  data: {
    student: student.id,
    course: course.id,
    certificateFile: certificateFile.id,
    status: 'valid',
  },
})
await cms.update({
  collection: 'students',
  id: student.id,
  data: { access: { ...student.access, canDownloadCertificates: false } },
  req,
  overrideAccess: true,
})
fileReq.routeParams = { id: String(certificateFile.id) }
assert.equal((await download(fileReq)).status, 403)
const duplicateApp = await cms.create({
  collection: 'applications',
  data: {
    applicantName: 'Duplicate',
    email: 'duplicate@example.invalid',
    phone: '123',
    intake: intake.id,
    agreedToPolicies: true,
    status: 'payment-submitted',
  },
})
await assert.rejects(
  () => submitPayment(req, duplicateApp, { code: 'ACCEPTANCE01' }),
  /already|invalid/,
)
const registrar = await cms.create({
  collection: 'users',
  data: { email: 'registrar@example.invalid', password: 'UniqueRegistrar123', role: 'registrar' },
})
await assert.rejects(
  async () =>
    cms.update({
      collection: 'users',
      id: registrar.id,
      data: { role: 'super-admin' },
      req: await createLocalReq({ user: registrar }, cms),
      overrideAccess: false,
    }),
  /not allowed/,
)
assert.equal((await cms.findByID({ collection: 'users', id: registrar.id })).role, 'registrar')
await cms.update({
  collection: 'students',
  id: student.id,
  data: { access: { ...student.access, portalAccess: 'suspended' } },
  req,
  overrideAccess: true,
})
await assert.rejects(
  () => cms.find({ collection: 'payments', req: studentReq, overrideAccess: false }),
  /not allowed/,
)
console.info(
  'PASS confirmation, repeat idempotency, enrollment, student access, admin exclusion, suspension',
)
await cms.destroy()
process.exit(0)
