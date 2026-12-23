import { APIError, type CollectionConfig } from 'payload'
import { isRole, isStaff, isSuper, nobody, SECTIONS, superOnly } from '../access/roles'
import { emailSettings, sendSafe } from '../lib/email/send'
import { passwordReset } from '../lib/email/templates'
import { serverOnly } from '../lib/fields'
import { requireTrustedForm, validEmail } from '../lib/forms'
import { keepOneSuperAdmin, passwordProblem, resetContent } from '../lib/staff'

const ownOrSuper = ({ req }: any) =>
  isSuper(req.user) ? true : req.user ? { id: { equals: req.user.id } } : false
const superField = ({ req }: any) => isSuper(req.user)
const alert = (name: string, label: string) => ({
  name,
  type: 'checkbox' as const,
  label,
  defaultValue: false,
  access: serverOnly,
})

export const Users: CollectionConfig = {
  slug: 'users',
  // Staff are looked after in Staff access, and students in Students.
  admin: { useAsTitle: 'fullName', group: 'Admin', hidden: true },
  access: {
    admin: ({ req }) => isStaff(req.user),
    read: ownOrSuper,
    // Everyone changes their own details through My profile, which checks each change.
    update: superOnly,
    create: async ({ req }) =>
      isSuper(req.user) ||
      (await req.payload.count({ collection: 'users', overrideAccess: true, req })).totalDocs === 0,
    // STAFF-6: old records must keep the name of the person who made them.
    delete: nobody,
  },
  auth: {
    tokenExpiration: 60 * 60 * 8,
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    cookies: { secure: process.env.NODE_ENV === 'production', sameSite: 'Lax' },
    forgotPassword: {
      expiration: 86400000,
      generateEmailSubject: () => 'Reset your Kenvision password',
      generateEmailHTML: async ({ token, req, user } = {}) => {
        const settings = req ? await emailSettings(req) : {}
        return resetContent(user, token || '', settings, passwordReset).html
      },
    },
  },
  endpoints: [
    {
      path: '/request-reset',
      method: 'post',
      handler: async (req) => {
        requireTrustedForm(req)
        const body = req.json ? await req.json() : {}
        const message = 'If that email exists, a password reset link has been sent.'
        if (!validEmail(body.email)) return Response.json({ success: true, message })
        const cms = req.payload as any
        const result = await cms.find({
          collection: 'users',
          where: { email: { equals: body.email.trim().toLowerCase() } },
          depth: 0,
          limit: 1,
          overrideAccess: true,
          req,
        })
        const user = result.docs[0]
        if (user && !user.removedAt) {
          try {
            const token = await cms.forgotPassword({
              collection: 'users',
              data: { email: user.email },
              disableEmail: true,
              req,
            })
            const settings = await emailSettings(req)
            await sendSafe(
              req,
              user.email,
              resetContent(user, token, settings, passwordReset),
              { collection: 'users', id: user.id, quiet: true },
              settings,
            )
          } catch {
            req.payload.logger.error({ msg: 'Password reset invitation could not be generated' })
          }
        }
        return Response.json({ success: true, message })
      },
    },
  ],
  hooks: {
    beforeOperation: [
      async ({ args, operation, req }) => {
        if ((operation as string) !== 'resetPassword') return args
        const { password, token } = (args as any).data || {}
        const { docs } = await (req.payload as any).find({
          collection: 'users',
          where: { resetPasswordToken: { equals: String(token || '') } },
          limit: 1,
          depth: 0,
          overrideAccess: true,
          req,
        })
        const problem = passwordProblem(password, docs[0]?.email, docs[0]?.role !== 'student')
        if (problem) throw new APIError(problem, 400)
        return args
      },
    ],
    beforeValidate: [
      async ({ data, operation, originalDoc, req }) => {
        if (!data) return data
        if (data.password) {
          const role = data.role || originalDoc?.role
          const problem = passwordProblem(
            data.password,
            data.email || originalDoc?.email,
            role !== 'student',
          )
          if (problem) throw new APIError(problem, 400)
        }
        // The first account has to be able to add the others.
        if (operation === 'create' && !data.role) {
          const { totalDocs } = await req.payload.count({
            collection: 'users',
            overrideAccess: true,
            req,
          })
          if (!totalDocs) data.role = 'super-admin'
        }
        return data
      },
    ],
    beforeChange: [
      async ({ data, operation, originalDoc, req }) => {
        if (operation === 'update') await keepOneSuperAdmin(req, originalDoc, { ...originalDoc, ...data })
        return data
      },
    ],
    beforeLogin: [
      ({ user }) => {
        if ((user as any).removedAt)
          throw new APIError('This account can no longer sign in. Ask a super admin.', 403)
        return user
      },
    ],
  },
  fields: [
    { name: 'fullName', type: 'text', label: 'Full name' },
    { name: 'phone', type: 'text', label: 'Phone' },
    {
      name: 'role',
      type: 'select',
      label: 'Role',
      required: true,
      defaultValue: 'student',
      options: ['super-admin', 'registrar', 'finance', 'editor', 'custom', 'student', 'admin'],
      access: { create: superField, update: superField },
    },
    // STAFF-2. Empty means the role's own list.
    {
      name: 'sections',
      type: 'select',
      label: 'Can use',
      hasMany: true,
      options: [...SECTIONS],
      access: { create: superField, update: superField },
    },
    {
      name: 'student',
      type: 'relationship',
      relationTo: 'students',
      access: { create: superField, update: superField },
    },
    { name: 'photo', type: 'upload', relationTo: 'staff-photos', access: serverOnly },
    alert('emailOnPayment', 'A payment is waiting to be confirmed'),
    alert('emailOnApplication', 'Someone applies for a class'),
    alert('emailOnEnquiry', 'A new enquiry comes in'),
    alert('emailOnIntakeFull', 'An intake is full'),
    { name: 'removedAt', type: 'date', index: true, access: serverOnly },
    { name: 'newEmail', type: 'email', access: { ...serverOnly, read: nobody } },
    { name: 'newEmailTokenHash', type: 'text', index: true, access: { ...serverOnly, read: nobody } },
    { name: 'newEmailExpiresAt', type: 'date', access: { ...serverOnly, read: nobody } },
    {
      name: 'emailLog',
      type: 'json',
      access: { ...serverOnly, read: ({ req }) => isRole(req.user, 'super-admin') },
    },
  ],
}
