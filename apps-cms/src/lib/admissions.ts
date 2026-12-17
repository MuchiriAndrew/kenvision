import { emailSettings, sendSafe } from './email/send'
import { paymentConfirmed } from './email/templates'
import { randomBytes, randomUUID } from 'node:crypto'
import type { PayloadRequest } from 'payload'
import { idOf, isRole } from '../access/roles'
export const sendInvite = async (req: PayloadRequest, student: any, intake?:any, applicationId?:string|number) => {
  const cms = req.payload as any
  try {
    const token = await cms.forgotPassword({collection:'users',data:{email:student.email},disableEmail:true,req})
    const settings=await emailSettings(req)
    await sendSafe(req,student.email,paymentConfirmed(student,token,intake,settings),applicationId?{collection:'applications',id:applicationId}:undefined,settings)
  } catch {
    req.payload.logger.error({msg:'Student invitation token could not be generated'})
    if(applicationId)await sendSafe(req,[],{subject:'Student account invitation',html:'',text:''},{collection:'applications',id:applicationId})
  }
}
export const confirmApplication = async (req: PayloadRequest, applicationId: string, body: any, internal?: { verifiedTumizi: true }) => {
  if (!internal?.verifiedTumizi && !isRole(req.user, 'admin', 'registrar', 'finance')) throw new Error('Not authorised')
  const amount = Number(body.amount),
    code = String(body.mpesaCode || '')
      .trim()
      .toUpperCase()
  if (!Number.isFinite(amount) || amount <= 0 || !code || code.length > 40)
    throw new Error('Enter a positive amount and M-Pesa code')
  const cms = req.payload as any
  const transactionID = await cms.db.beginTransaction()
  if (transactionID == null) throw new Error('Database transactions are required')
  const tx = { ...req, transactionID } as PayloadRequest
  let student: any
  try {
    // PostgreSQL row lock serializes repeated confirmations before checking status.
    const session = cms.db.sessions[transactionID]
    if (session?.db) {
      const { sql } = await import('@payloadcms/db-postgres')
      await session.db.execute(
        sql`SELECT id FROM applications WHERE id = ${applicationId} FOR UPDATE`,
      )
    }
    const application = await cms.findByID({
      collection: 'applications',
      id: applicationId,
      depth: 1,
      req: tx,
      overrideAccess: true,
    })
    if (application.status === 'confirmed') {
      await cms.db.commitTransaction(transactionID)
      return { success: true, alreadyConfirmed: true, student: idOf(application.student) }
    }
    if (!['new', 'awaiting-payment', 'payment-submitted', 'reviewing'].includes(application.status))
      throw new Error('This application cannot be confirmed')
    const duplicate = await cms.find({
      collection: 'payments',
      where: { mpesaCode: { equals: code } },
      limit: 1,
      req: tx,
      overrideAccess: true,
    })
    if (duplicate.docs.length) throw new Error('M-Pesa code already recorded')
    const intake =
      typeof application.intake === 'object'
        ? application.intake
        : await cms.findByID({
            collection: 'intakes',
            id: application.intake,
            req: tx,
            overrideAccess: true,
          })
    const people = [
      ...new Map(
        [
          {
            fullName: application.applicantName,
            email: application.email,
            phone: application.phone,
          },
          ...(application.trainees || []),
        ].map((person: any) => [person.email.toLowerCase(), person]),
      ).values(),
    ] as any[]
    if (internal?.verifiedTumizi) {
      if (people.length !== Number(application.traineeCount || 1))
        throw new Error('Complete the named trainee details before granting access')
      if (!session?.db) throw new Error('Intake locking required')
      const { sql } = await import('@payloadcms/db-postgres')
      await session.db.execute(sql`SELECT id FROM intakes WHERE id = ${intake.id} FOR UPDATE`)
      const seats = await cms.count({collection:'enrollments',where:{and:[{intake:{equals:intake.id}},{status:{in:['confirmed','in-progress','completed']}}]},req:tx,overrideAccess:true})
      if (intake.seatLimit && seats.totalDocs + people.length > intake.seatLimit)
        throw new Error('Staff must review intake capacity')
    }
    const studentIds = []
    for (const person of people) {
      const found = await cms.find({
        collection: 'students',
        where: { email: { equals: person.email.toLowerCase() } },
        limit: 1,
        req: tx,
        overrideAccess: true,
      })
      const old = found.docs[0]
      const courses = [
        ...new Set([
          ...(old?.access?.courses || []).map(idOf),
          ...(intake.courses || []).map(idOf),
        ]),
      ]
      const data = {
        ...person,
        email: person.email.toLowerCase(),
        organization: application.organization,
        country: application.country,
        studentNumber:
          old?.studentNumber ||
          `KV-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`,
        status: 'active',
        access: {
          ...old?.access,
          portalAccess: 'active',
          courses,
          canBookClasses: true,
          canDownloadCertificates: true,
        },
      }
      student = old
        ? await cms.update({
            collection: 'students',
            id: old.id,
            data,
            req: tx,
            overrideAccess: true,
          })
        : await cms.create({ collection: 'students', data, req: tx, overrideAccess: true })
      studentIds.push(student.id)
      await cms.create({
        collection: 'enrollments',
        data: {
          student: student.id,
          intake: intake.id,
          status: 'confirmed',
          source: 'application',
          application: application.id,
        },
        req: tx,
        overrideAccess: true,
      })
      const users = await cms.find({
        collection: 'users',
        where: { email: { equals: student.email } },
        limit: 1,
        req: tx,
        overrideAccess: true,
      })
      let user = users.docs[0]
      if (user && user.role !== 'student')
        throw new Error('Applicant email belongs to a staff account')
      if (!user)
        user = await cms.create({
          collection: 'users',
          data: {
            email: student.email,
            fullName: student.fullName,
            role: 'student',
            student: student.id,
            password: randomBytes(32).toString('hex'),
          },
          req: tx,
          overrideAccess: true,
        })
      await cms.update({
        collection: 'students',
        id: student.id,
        data: { user: user.id },
        req: tx,
        overrideAccess: true,
      })
    }
    await cms.create({
      collection: 'payments',
      data: {
        reference: application.reference || `KV-${application.id}`,
        application: application.id,
        mpesaCode: code,
        student: studentIds[0],
        intake: intake.id,
        amount,
        currency: ['KES', 'USD'].includes(body.currency) ? body.currency : intake.currency || 'KES',
        method: 'M-Pesa',
        ...(internal?.verifiedTumizi ? { notes: 'Automatically confirmed against Tumizi production payment and receipt.' } : {}),
        status: 'confirmed',
        paidAt: body.paidAt || new Date().toISOString(),
        confirmedBy: req.user?.id,
      },
      req: tx,
      overrideAccess: true,
    })
    await cms.update({
      collection: 'applications',
      id: application.id,
      data: {
        status: 'confirmed',
        paymentStatus: 'paid',
        student: studentIds[0],
        confirmedAt: new Date().toISOString(),
        confirmedBy: req.user?.id,
        mpesaCode: code,
      },
      req: tx,
      overrideAccess: true,
    })
    await cms.db.commitTransaction(transactionID)
    for (const person of people) await sendInvite({ ...req, transactionID: undefined }, person, intake, application.id)
    return { success: true, student: studentIds[0] }
  } catch (error) {
    await cms.db.rollbackTransaction(transactionID)
    throw error
  }
}
export const actionEndpoint =
  (action: (req: PayloadRequest, body: any) => Promise<any>) => async (req: PayloadRequest) => {
    try {
      const body = req.json ? await req.json() : {}
      return Response.json(await action(req, body))
    } catch (error: any) {
      return Response.json({ error: error.message }, { status: error.status && error.status >= 400 && error.status < 500 ? error.status : 400 })
    }
  }
