import { createHash, randomBytes } from 'node:crypto'
import { APIError, type Endpoint, type PayloadRequest } from 'payload'
import { idOf, isStaff, isSuper, ROLE_LABELS, ROLE_SECTIONS, SECTIONS, sectionsOf, type Section } from '../access/roles'
import { NO_ACCESS } from './admissions'
import { inTransaction, withContext } from './context'
import { DAY } from './dates'
import { actionEndpoint } from './endpoint'
import { emailSettings, sendSafe } from './email/send'
import { confirmEmailChange, staffInvitation, staffPasswordReset } from './email/templates'
import { EMAIL_MESSAGE } from './fields'
import { publicText, validEmail } from './forms'
import { record } from './history'
import { PHOTO_LIMIT } from '../collections/StaffPhotos'

/** STAFF-5. */
export const INVITATION_DAYS = 7
export const STAFF_ROLES = ['super-admin', 'registrar', 'finance', 'editor', 'custom']
const fingerprint = (token: string) => createHash('sha256').update(token).digest('hex')
const newToken = () => randomBytes(32).toString('hex')
const superAdmin = (req: PayloadRequest) => {
  if (!isSuper(req.user)) throw new APIError(NO_ACCESS, 403)
}

export const passwordProblem = (password: unknown, email?: string | null, staff = true) => {
  const least = staff ? 12 : 10
  if (typeof password !== 'string' || password.length < least) return `Use at least ${least} characters`
  if (password.length > 200) return 'Use at most 200 characters'
  if (password.toLowerCase() === email?.toLowerCase()) return 'Don’t use your email as your password'
  if (/^(.)\1+$/.test(password) || ['password1234', '123456789012', 'qwerty123456'].includes(password.toLowerCase()))
    return 'Choose a password that is harder to guess'
  return undefined
}
/** STAFF-2: the ticks decide. When they differ from the role's own list, the role is Custom. */
export const accessFrom = (body: any): { role: string; sections: Section[] | null } => {
  if (!STAFF_ROLES.includes(body.role)) throw new APIError('Choose what they do', 400)
  if (body.role === 'super-admin') return { role: 'super-admin', sections: null }
  const known = SECTIONS.map((s) => s.value)
  const asked = Array.isArray(body.sections) ? body.sections : ROLE_SECTIONS[body.role] || []
  const sections = known.filter((value) => asked.includes(value))
  const match = Object.entries(ROLE_SECTIONS).find(
    ([, list]) => list.length === sections.length && list.every((value) => sections.includes(value)),
  )
  return { role: match ? match[0] : 'custom', sections }
}
const describe = (access: { role: string; sections: Section[] | null }) =>
  access.sections
    ? SECTIONS.filter((s) => access.sections!.includes(s.value)).map((s) => s.label).join(', ') || 'Nothing'
    : 'Everything'

const findUser = async (req: PayloadRequest, email: string) =>
  (
    await (req.payload as any).find({
      collection: 'users',
      where: { email: { equals: email } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      req,
    })
  ).docs[0]
const openInvitations = async (req: PayloadRequest, where: any) =>
  (
    await (req.payload as any).find({
      collection: 'staff-invitations',
      where: { and: [{ acceptedAt: { exists: false } }, { cancelledAt: { exists: false } }, where] },
      pagination: false,
      depth: 0,
      overrideAccess: true,
      req,
    })
  ).docs
const change = (req: PayloadRequest, id: unknown, data: any) =>
  (req.payload as any).update({
    collection: 'staff-invitations',
    id,
    data,
    depth: 0,
    overrideAccess: true,
    req,
  })

async function sendInvitation(req: PayloadRequest, invitation: any) {
  const token = newToken()
  await change(req, invitation.id, {
    tokenHash: fingerprint(token),
    expiresAt: new Date(Date.now() + INVITATION_DAYS * DAY).toISOString(),
  })
  const settings = await emailSettings(req)
  const { status } = await sendSafe(req, invitation.email, staffInvitation(invitation, token, settings), undefined, settings)
  return status === 'failed'
}
const invite = async (req: PayloadRequest, body: any) => {
  superAdmin(req)
  const fullName = publicText(body.fullName, 160)
  const email = publicText(body.email, 254).toLowerCase()
  if (!fullName) throw new APIError('Add their name', 400)
  if (!email) throw new APIError('Add their email', 400)
  if (!validEmail(email)) throw new APIError(EMAIL_MESSAGE, 400)
  const access = accessFrom(body)
  const existing = await findUser(req, email)
  if (existing && !existing.removedAt)
    throw new APIError(
      isStaff(existing) ? 'Someone with this email is already on the list' : 'A student account uses this email. Use another one',
      409,
    )
  if ((await openInvitations(req, { email: { equals: email } })).length)
    throw new APIError('Someone with this email is already on the list', 409)
  const invitation = await (req.payload as any).create({
    collection: 'staff-invitations',
    data: { fullName, email, ...access, invitedBy: req.user!.id, expiresAt: new Date().toISOString() },
    depth: 0,
    overrideAccess: true,
    req,
  })
  await record(req, {
    action: `Invited ${fullName} to the CMS`,
    kind: 'invitation',
    section: 'Staff access',
    record: { collection: 'staff-invitations', id: invitation.id, title: fullName },
    changes: [
      { label: 'Role', to: ROLE_LABELS[access.role] },
      { label: 'Can use', to: describe(access) },
    ],
  })
  return { success: true, id: invitation.id, emailFailed: await sendInvitation(req, invitation) }
}
const invitationOf = async (req: PayloadRequest) => {
  superAdmin(req)
  const [invitation] = await openInvitations(req, { id: { equals: String(req.routeParams?.id) } })
  if (!invitation) throw new APIError('This invitation was already used or cancelled', 409)
  return invitation
}
const note = (req: PayloadRequest, invitation: any, action: string) =>
  record(req, {
    action,
    kind: 'invitation',
    section: 'Staff access',
    record: { collection: 'staff-invitations', id: invitation.id, title: invitation.fullName },
  })

/** The invitation a link belongs to, if the link still works. */
export async function readInvitation(req: PayloadRequest, token: unknown) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return null
  const [invitation] = await openInvitations(req, { tokenHash: { equals: fingerprint(token) } })
  return invitation && new Date(invitation.expiresAt).getTime() > Date.now() ? invitation : null
}
const LINK_USED = 'This link has expired or was already used. Ask a super admin for a new one.'
const accept = async (req: PayloadRequest, body: any) =>
  inTransaction(req, async (tx, lock) => {
    const found = await readInvitation(tx, body.token)
    if (!found) throw new APIError(LINK_USED, 410)
    await lock('staff_invitations', found.id)
    const invitation = await readInvitation(tx, body.token)
    if (!invitation) throw new APIError(LINK_USED, 410)
    const problem = passwordProblem(body.password, invitation.email)
    if (problem) throw new APIError(problem, 400)
    const existing = await findUser(tx, invitation.email)
    if (existing && !existing.removedAt) throw new APIError(LINK_USED, 410)
    const data = {
      email: invitation.email,
      fullName: invitation.fullName,
      password: body.password,
      role: invitation.role,
      sections: invitation.sections?.length ? invitation.sections : invitation.role === 'super-admin' ? null : [],
      removedAt: null,
      loginAttempts: 0,
    }
    const quiet = withContext(tx, {
      history: { action: `${invitation.fullName} joined the CMS`, kind: 'invitation', who: invitation.fullName },
      managingStaff: true,
    })
    if (existing)
      await (tx.payload as any).update({ collection: 'users', id: existing.id, data, overrideAccess: true, req: quiet })
    else await (tx.payload as any).create({ collection: 'users', data, overrideAccess: true, req: quiet })
    await change(tx, invitation.id, { acceptedAt: new Date().toISOString(), tokenHash: null })
    return { success: true }
  })

const member = async (req: PayloadRequest, id: unknown) => {
  const user = await (req.payload as any).findByID({
    collection: 'users',
    id: String(id),
    depth: 0,
    overrideAccess: true,
    disableErrors: true,
    req,
  })
  if (!user || user.role === 'student' || user.removedAt)
    throw new APIError('This person is not on the list any more', 404)
  return user
}
const setAccess = async (req: PayloadRequest, body: any) => {
  superAdmin(req)
  const user = await member(req, req.routeParams?.id)
  const access = accessFrom(body)
  const before = { role: user.role === 'admin' ? 'super-admin' : user.role, sections: isSuper(user) ? null : sectionsOf(user) }
  await (req.payload as any).update({
    collection: 'users',
    id: user.id,
    data: access,
    depth: 0,
    overrideAccess: true,
    req: withContext(req, {
      history: {
        action: `Changed what ${user.fullName || user.email} can use`,
        kind: 'access',
        changes: [
          ...(before.role !== access.role
            ? [{ label: 'Role', from: ROLE_LABELS[before.role], to: ROLE_LABELS[access.role] }]
            : []),
          { label: 'Can use', from: describe(before), to: describe(access) },
        ],
      },
    }),
  })
  return { success: true, ...access }
}
const remove = async (req: PayloadRequest) => {
  superAdmin(req)
  const user = await member(req, req.routeParams?.id)
  await (req.payload as any).update({
    collection: 'users',
    id: user.id,
    // Without a session the next click anywhere asks them to sign in, and they no longer can.
    data: { removedAt: new Date().toISOString(), sessions: [] },
    depth: 0,
    overrideAccess: true,
    req: withContext(req, {
      history: { action: `Removed ${user.fullName || user.email} from the CMS`, kind: 'access' },
    }),
  })
  return { success: true }
}

/** Refuses a change that would leave nobody who can manage the CMS. */
export async function keepOneSuperAdmin(req: PayloadRequest, before: any, after: any) {
  if (!isSuper(before) || isSuper(after)) return
  const { totalDocs } = await req.payload.count({
    collection: 'users',
    where: {
      and: [
        { id: { not_equals: before.id } },
        { role: { in: ['super-admin', 'admin'] } },
        { removedAt: { exists: false } },
      ],
    },
    overrideAccess: true,
    req,
  })
  if (!totalDocs) throw new APIError('The last super admin can’t be removed', 409)
}

/** The small photo of one person. The file itself is only served to staff. */
export async function photoOf(req: PayloadRequest, id: unknown): Promise<string | undefined> {
  if (!id) return undefined
  const photo = await (req.payload as any).findByID({
    collection: 'staff-photos',
    id,
    depth: 0,
    overrideAccess: true,
    disableErrors: true,
    req,
  })
  return photo?.sizes?.small?.url || photo?.url || undefined
}

/* ---- My profile ---- */
const me = (req: PayloadRequest) => {
  if (!isStaff(req.user)) throw new APIError('Sign in again', 401)
  return req.user as any
}
const updateMe = (req: PayloadRequest, data: any, history: unknown = undefined) =>
  (req.payload as any).update({
    collection: 'users',
    id: me(req).id,
    data,
    depth: 0,
    overrideAccess: true,
    req: withContext(req, { history }),
  })
const ALERTS = ['emailOnPayment', 'emailOnApplication', 'emailOnEnquiry', 'emailOnIntakeFull']
const saveProfile = async (req: PayloadRequest, body: any) => {
  const user = me(req)
  const data: any = {}
  let message: string | undefined
  if ('fullName' in body) {
    data.fullName = publicText(body.fullName, 160)
    if (!data.fullName) throw new APIError('Add your name', 400)
  }
  if ('phone' in body) data.phone = publicText(body.phone, 40)
  for (const name of ALERTS) if (typeof body[name] === 'boolean') data[name] = body[name]
  if ('email' in body) {
    const email = publicText(body.email, 254).toLowerCase()
    if (!email) throw new APIError('Add your email', 400)
    if (!validEmail(email)) throw new APIError(EMAIL_MESSAGE, 400)
    if (email !== user.email) {
      if (await findUser(req, email)) throw new APIError('Someone already uses this email', 409)
      const token = newToken()
      Object.assign(data, {
        newEmail: email,
        newEmailTokenHash: fingerprint(token),
        newEmailExpiresAt: new Date(Date.now() + DAY).toISOString(),
      })
      const settings = await emailSettings(req)
      const { status } = await sendSafe(
        req,
        email,
        confirmEmailChange(data.fullName || user.fullName || '', token, settings),
        undefined,
        settings,
      )
      if (status === 'failed') throw new APIError('We could not send the email to confirm the change. Try again later.', 502)
      message = `Open the link we sent to ${email} to finish changing your email.`
    }
  }
  await updateMe(req, data)
  return { success: true, message }
}
const confirmEmail = async (req: PayloadRequest, body: any) => {
  const token = typeof body.token === 'string' ? body.token : ''
  const { docs } = await (req.payload as any).find({
    collection: 'users',
    where: { newEmailTokenHash: { equals: fingerprint(token) } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    showHiddenFields: true,
    req,
  })
  const user = docs[0]
  if (!token || !user || user.removedAt || new Date(user.newEmailExpiresAt).getTime() < Date.now())
    throw new APIError('This link has expired or was already used. Change your email again in My profile.', 410)
  if (await findUser(req, user.newEmail)) throw new APIError('Someone already uses this email', 409)
  await (req.payload as any).update({
    collection: 'users',
    id: user.id,
    data: { email: user.newEmail, newEmail: null, newEmailTokenHash: null, newEmailExpiresAt: null },
    depth: 0,
    overrideAccess: true,
    req: withContext(req, { history: { action: 'Changed their sign-in email', kind: 'access', who: user.fullName || user.email } }),
  })
  return { success: true }
}
const changePassword = async (req: PayloadRequest, body: any) => {
  const user = me(req)
  // Signing in again is the only check Payload offers for the current password. It also counts wrong tries.
  const sessions = async () =>
    (
      await (req.payload as any).findByID({
        collection: 'users',
        id: user.id,
        depth: 0,
        overrideAccess: true,
        showHiddenFields: true,
        req,
      })
    ).sessions || []
  const before = await sessions()
  try {
    await req.payload.login({ collection: 'users', data: { email: user.email, password: String(body.current || '') } })
  } catch {
    throw new APIError('This is not your current password', 400)
  }
  const problem = passwordProblem(body.password, user.email)
  if (problem) throw new APIError(problem, 400)
  // Everyone else signed in with the old password is signed out. This browser stays.
  const current = before.filter((session: any) => session.id === (user as any)._sid)
  await updateMe(req, { password: body.password, sessions: current }, { action: 'Changed their password', kind: 'access' })
  return { success: true }
}
const savePhoto = async (req: PayloadRequest) => {
  const user = me(req)
  const form = await (req as any).formData()
  const file = form.get('file') as File | null
  if (!file || typeof file === 'string') throw new APIError('Choose a photo', 400)
  if (!['image/jpeg', 'image/png'].includes(file.type)) throw new APIError('Choose a JPG or PNG photo', 400)
  if (file.size > PHOTO_LIMIT) throw new APIError('Choose a photo up to 5 MB', 400)
  const data = Buffer.from(await file.arrayBuffer())
  const png = data.subarray(0, 4).toString('hex') === '89504e47'
  const jpg = data.subarray(0, 3).toString('hex') === 'ffd8ff'
  if (!png && !jpg) throw new APIError('Choose a JPG or PNG photo', 400)
  const photo = await (req.payload as any).create({
    collection: 'staff-photos',
    data: {},
    file: { data, mimetype: png ? 'image/png' : 'image/jpeg', name: `${randomBytes(8).toString('hex')}.${png ? 'png' : 'jpg'}`, size: data.length },
    overrideAccess: true,
    req,
  })
  await updateMe(req, { photo: photo.id }, { action: 'Changed their profile photo' })
  if (user.photo)
    await (req.payload as any).delete({ collection: 'staff-photos', id: idOf(user.photo), overrideAccess: true, req })
  return { success: true, url: photo.sizes?.small?.url || photo.url }
}
const removePhoto = async (req: PayloadRequest) => {
  const user = me(req)
  if (!user.photo) return { success: true }
  await updateMe(req, { photo: null }, { action: 'Removed their profile photo' })
  await (req.payload as any).delete({ collection: 'staff-photos', id: idOf(user.photo), overrideAccess: true, req })
  return { success: true }
}

/** Forgotten password for staff keeps them in the CMS. Students are sent to the website. */
export const resetContent = (user: any, token: string, settings: any, student: (token: string, s: any) => any) =>
  user?.role === 'student' ? student(token, settings) : staffPasswordReset(token, settings)

const post = (path: string, action: (req: PayloadRequest, body: any) => Promise<any>): Endpoint => ({
  path,
  method: 'post',
  handler: actionEndpoint(action),
})
export const staffEndpoints: Endpoint[] = [
  post('/staff/invite', invite),
  post('/staff/invitations/:id/resend', async (req) => {
    const invitation = await invitationOf(req)
    const emailFailed = await sendInvitation(req, invitation)
    await note(req, invitation, `Sent ${invitation.fullName}’s invitation again`)
    return { success: true, emailFailed }
  }),
  post('/staff/invitations/:id/cancel', async (req) => {
    const invitation = await invitationOf(req)
    await change(req, invitation.id, { cancelledAt: new Date().toISOString(), tokenHash: null })
    await note(req, invitation, `Cancelled ${invitation.fullName}’s invitation`)
    return { success: true }
  }),
  post('/staff/join', accept),
  post('/staff/:id/access', setAccess),
  post('/staff/:id/remove', remove),
  post('/profile', saveProfile),
  post('/profile/password', changePassword),
  post('/profile/confirm-email', confirmEmail),
  post('/profile/photo/remove', removePhoto),
  {
    path: '/profile/photo',
    method: 'post',
    handler: async (req) => {
      try {
        return Response.json(await savePhoto(req))
      } catch (error: any) {
        if (!error.status) req.payload.logger.error({ err: error, msg: 'A photo could not be saved' })
        return Response.json({ error: error.message }, { status: error.status || 400 })
      }
    },
  },
]
