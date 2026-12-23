import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { PDFDocument, rgb, StandardFonts, type PDFFont } from 'pdf-lib'
import { APIError, type PayloadRequest } from 'payload'
import QRCode from 'qrcode'
import { can, idOf } from '../access/roles'
import { NO_ACCESS } from './admissions'
import { inTransaction, withContext } from './context'
import { formatDate } from './dates'
import { emailSettings, sendSafe } from './email/send'
import { certificateIssued } from './email/templates'
import { HOLDS_PLACE, intakeState } from './intakes'

export const newCode = () => `KVT-${randomBytes(6).toString('hex').toUpperCase()}`
export const verifyUrl = (code: string) =>
  `${process.env.SITE_URL || 'http://localhost:3000'}/verify?code=${encodeURIComponent(code)}`

/** The built-in fonts only know Western European letters. Anything else falls back to its plain letter. */
const printable = (font: PDFFont, text: string) =>
  [...text]
    .map((letter) => {
      for (const option of [letter, letter.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')])
        try {
          font.encodeText(option)
          return option
        } catch {
          /* try the next one */
        }
      return '?'
    })
    .join('')

/**
 * The file a student downloads. The layout and wording are placeholders until Kenvision supplies its own,
 * so nothing on it claims a signature.
 */
export async function certificatePdf(details: { name: string; course: string; date: string; code: string }) {
  const pdf = await PDFDocument.create()
  const page = pdf.addPage([842, 595])
  const [plain, bold] = [
    await pdf.embedFont(StandardFonts.Helvetica),
    await pdf.embedFont(StandardFonts.HelveticaBold),
  ]
  const [ink, mute, blue] = [rgb(0.09, 0.1, 0.18), rgb(0.34, 0.36, 0.46), rgb(0.2, 0.26, 0.6)]
  const centre = (text: string, y: number, size: number, font: PDFFont, color = ink) => {
    const line = printable(font, text)
    let fit = size
    while (fit > 10 && font.widthOfTextAtSize(line, fit) > 700) fit -= 1
    page.drawText(line, { x: (842 - font.widthOfTextAtSize(line, fit)) / 2, y, size: fit, font, color })
  }
  page.drawRectangle({ x: 24, y: 24, width: 794, height: 547, borderColor: blue, borderWidth: 2 })
  try {
    const logo = await pdf.embedPng(await readFile(path.resolve(process.cwd(), 'public/brand/logo.png')))
    const size = logo.scaleToFit(190, 90)
    page.drawImage(logo, { x: (842 - size.width) / 2, y: 462, ...size })
  } catch {
    centre('Kenvision Techniks', 490, 26, bold, blue)
  }
  centre('Certificate of Completion', 400, 34, bold, blue)
  centre('This certifies that', 358, 14, plain, mute)
  centre(details.name, 314, 32, bold)
  centre('has completed', 278, 14, plain, mute)
  centre(details.course, 240, 22, bold)
  centre(details.date, 206, 14, plain, mute)
  const qr = await pdf.embedPng(await QRCode.toBuffer(verifyUrl(details.code), { margin: 0, width: 300 }))
  page.drawImage(qr, { x: 381, y: 86, width: 80, height: 80 })
  centre(details.code, 66, 11, bold)
  centre(`Check this certificate at ${new URL(verifyUrl('')).host}/verify`, 48, 9, plain, mute)
  pdf.setTitle(`Certificate ${details.code}`)
  return Buffer.from(await pdf.save())
}

const titleOf = (code: string) => `Certificate ${code}`
/** Whether a certificate's file is the one made below, and not one staff chose. */
export const madeHere = async (req: PayloadRequest, file: unknown, code: string) => {
  const doc = await (req.payload as any).findByID({
    collection: 'files',
    id: file,
    depth: 0,
    overrideAccess: true,
    disableErrors: true,
    req,
  })
  return !doc || doc.title === titleOf(code)
}

/** Adds the PDF to a certificate that has none. */
export async function attachFile(req: PayloadRequest, certificate: any) {
  if (certificate.certificateFile) return idOf(certificate.certificateFile)
  const cms = req.payload as any
  const find = (collection: string, id: unknown) =>
    cms.findByID({ collection, id: idOf(id), depth: 0, overrideAccess: true, req })
  const [student, course] = [
    await find('students', certificate.student),
    await find('courses', certificate.course),
  ]
  const data = await certificatePdf({
    name: student.fullName,
    course: course.title,
    date: formatDate(certificate.issuedAt),
    code: certificate.code,
  })
  const file = await cms.create({
    collection: 'files',
    data: { title: titleOf(certificate.code), purpose: 'certificate' },
    file: { data, mimetype: 'application/pdf', name: `${certificate.code}.pdf`, size: data.length },
    overrideAccess: true,
    req: withContext(req, { history: false }),
  })
  return file.id
}
export async function emailCertificate(req: PayloadRequest, id: string | number) {
  if (!can(req.user, 'certificates')) throw new APIError(NO_ACCESS, 403)
  const doc = await (req.payload as any).findByID({
    collection: 'certificates',
    id,
    depth: 1,
    overrideAccess: true,
    req,
  })
  if (doc.status !== 'valid') throw new APIError('This certificate is cancelled', 409)
  const settings = await emailSettings(req)
  const { status } = await sendSafe(
    req,
    doc.student?.email,
    certificateIssued(doc, settings),
    { collection: 'certificates', id: doc.id, to: doc.student?.fullName?.split(' ')[0] },
    settings,
  )
  return { success: true, emailFailed: status === 'failed' || status === 'skipped' }
}

/** CLS-5 to CLS-7: one certificate each, with its own code, for people who finished the class. */
export async function issueForClass(req: PayloadRequest, id: string, body: any) {
  if (!can(req.user, 'certificates')) throw new APIError(NO_ACCESS, 403)
  const chosen: string[] = [...new Set<string>((Array.isArray(body.students) ? body.students : []).map(String))]
  if (!chosen.length) throw new APIError('Tick at least one person', 400)
  const made = await inTransaction(req, async (tx, lock) => {
    const cms = tx.payload as any
    await lock('intakes', id)
    const intake = await cms.findByID({ collection: 'intakes', id, depth: 0, overrideAccess: true, req: tx })
    if (intakeState(intake, 0) !== 'ended')
      throw new APIError('You can issue certificates once the class has ended', 409)
    const course = idOf(intake.courses?.[0])
    if (!course) throw new APIError('Choose a course for this intake first', 400)
    const get = async (collection: string, where: any) =>
      (await cms.find({ collection, where, pagination: false, depth: 0, overrideAccess: true, req: tx })).docs
    const inClass = new Set(
      (
        await get('enrollments', {
          and: [{ intake: { equals: intake.id } }, { status: { in: HOLDS_PLACE } }],
        })
      ).map((doc: any) => String(idOf(doc.student))),
    )
    const have = new Set(
      (
        await get('certificates', {
          and: [{ intake: { equals: intake.id } }, { status: { equals: 'valid' } }],
        })
      ).map((doc: any) => String(idOf(doc.student))),
    )
    const ids = []
    for (const student of chosen) {
      if (!inClass.has(student)) throw new APIError('This person has no place in the class', 400)
      if (have.has(student)) continue
      const doc = await cms.create({
        collection: 'certificates',
        data: {
          student: Number(student),
          course,
          intake: intake.id,
          code: newCode(),
          issuedAt: new Date().toISOString(),
          status: 'valid',
        },
        depth: 0,
        overrideAccess: true,
        req: withContext(tx, { skipEmail: true }),
      })
      ids.push(doc.id)
    }
    return ids
  })
  let failed = 0
  for (const certificate of made) if ((await emailCertificate(req, certificate)).emailFailed) failed++
  return { success: true, issued: made.length, failed }
}
