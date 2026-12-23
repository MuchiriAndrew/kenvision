import { APIError, type CollectionConfig } from 'payload'
import { activeStudent, can, hasSection, idOf } from '../access/roles'
import { NO_ACCESS } from '../lib/admissions'
import { withContext } from '../lib/context'
import { emailSettings, sendSafe } from '../lib/email/send'
import { announcementEmail } from '../lib/email/templates'
import { actionEndpoint } from '../lib/endpoint'
import { card, choice, day, needed, section, serverOnly } from '../lib/fields'
import { record } from '../lib/history'
import { HOLDS_PLACE } from '../lib/intakes'
import { notify } from '../lib/notify'
import { options, plural } from '../lib/text'

const whole = 'Choose who it is for'

export const Announcements: CollectionConfig = {
  slug: 'announcements',
  labels: { singular: 'Announcement', plural: 'Announcements' },
  admin: { group: 'Training', useAsTitle: 'title' },
  access: {
    read: async ({ req }) => {
      if (can(req.user, 'announcements')) return true
      const student = await activeStudent(req)
      if (!student) return false
      const enrollments = await req.payload.find({
        collection: 'enrollments',
        where: { and: [{ student: { equals: student.id } }, { status: { in: HOLDS_PLACE } }] },
        depth: 0,
        limit: 1000,
        overrideAccess: true,
        req,
      })
      return {
        and: [
          { published: { equals: true } },
          {
            or: [
              { audience: { equals: 'all' } },
              {
                and: [
                  { audience: { equals: 'course' } },
                  { course: { in: (student.access?.courses || []).map(idOf) } },
                ],
              },
              {
                and: [
                  { audience: { equals: 'intake' } },
                  { intake: { in: enrollments.docs.map((e: any) => idOf(e.intake)) } },
                ],
              },
            ],
          },
        ],
      } as any
    },
    create: hasSection('announcements'),
    update: hasSection('announcements'),
    delete: hasSection('announcements'),
  },
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        if (data.published && !originalDoc?.published) data.postedAt = new Date().toISOString()
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req, context }) => {
        if (
          context.skipEmail ||
          !doc.published ||
          !doc.notifyByEmail ||
          (previousDoc?.published && previousDoc?.notifyByEmail)
        )
          return doc
        const cms = req.payload as any
        const settings = await emailSettings(req)
        let ids: any[] | null = null
        if (doc.audience === 'intake') {
          const enrollment = await cms.find({
            collection: 'enrollments',
            where: { and: [{ intake: { equals: idOf(doc.intake) } }, { status: { in: HOLDS_PLACE } }] },
            depth: 0,
            limit: 0,
            overrideAccess: true,
            req,
          })
          ids = enrollment.docs.map((e: any) => idOf(e.student))
        }
        const where: any = {
          and: [
            { 'access.portalAccess': { equals: 'active' } },
            { archivedAt: { exists: false } },
            {
              or: [
                { 'access.accessExpiresAt': { exists: false } },
                { 'access.accessExpiresAt': { greater_than: new Date().toISOString() } },
              ],
            },
          ],
        }
        if (ids) where.and.push({ id: { in: ids } })
        if (doc.audience === 'course') where.and.push({ 'access.courses': { in: [idOf(doc.course)] } })
        const recipients = await cms.find({
          collection: 'students',
          where,
          depth: 0,
          limit: 0,
          overrideAccess: true,
          req,
        })
        let sent = 0
        for (const student of recipients.docs) {
          const { status } = await sendSafe(
            req,
            student.email,
            announcementEmail(doc, settings),
            { collection: 'announcements', id: doc.id, quiet: true },
            settings,
          )
          if (status !== 'failed') sent++
        }
        await record(req, {
          action: `Emailed “${doc.title}” to ${plural(sent, 'student')}`,
          kind: 'email',
          section: 'Announcements',
          record: { collection: 'announcements', id: doc.id, title: doc.title },
        })
        return doc
      },
    ],
  },
  endpoints: [
    {
      path: '/:id/send',
      method: 'post',
      handler: actionEndpoint(async (req) => {
        if (!can(req.user, 'announcements')) throw new APIError(NO_ACCESS, 403)
        const doc: any = await req.payload.findByID({
          collection: 'announcements',
          id: String(req.routeParams?.id),
          depth: 0,
          overrideAccess: true,
          req,
        })
        if (doc.published) throw new APIError('This announcement was already sent', 409)
        await req.payload.update({
          collection: 'announcements',
          id: doc.id,
          data: { published: true },
          overrideAccess: true,
          req: withContext(req, {
            history: { action: `Sent the announcement “${doc.title}”`, kind: 'status' },
          }),
        })
        await notify(req, {
          kind: 'announcement',
          section: 'announcements',
          text: 'Your announcement was sent',
          detail: doc.title,
          record: { collection: 'announcements', id: doc.id },
        })
        return { success: true }
      }),
    },
  ],
  fields: [
    card('Announcement', [
      { name: 'title', type: 'text', label: 'Title', required: true, ...needed('Add a title') },
      {
        name: 'message',
        type: 'textarea',
        label: 'Message',
        required: true,
        admin: { rows: 4 },
        ...needed('Write the message'),
      },
      {
        name: 'audience',
        type: 'select',
        label: 'Send to',
        defaultValue: 'all',
        options: options('audience'),
        admin: { components: { Field: choice } },
      },
      {
        name: 'intake',
        type: 'relationship',
        relationTo: 'intakes',
        label: 'Which intake',
        admin: {
          allowCreate: false,
          allowEdit: false,
          condition: (data) => data?.audience === 'intake',
          className: 'kv-needed',
        },
        validate: (value: unknown, { data }: any) =>
          data?.audience !== 'intake' || Boolean(value) || whole,
      },
      {
        name: 'course',
        type: 'relationship',
        relationTo: 'courses',
        label: 'Which course',
        admin: {
          allowCreate: false,
          allowEdit: false,
          condition: (data) => data?.audience === 'course',
          className: 'kv-needed',
        },
        validate: (value: unknown, { data }: any) =>
          data?.audience !== 'course' || Boolean(value) || whole,
      },
      {
        name: 'notifyByEmail',
        type: 'checkbox',
        label: 'Also send by email',
        defaultValue: false,
      },
    ]),
    {
      name: 'postedAt',
      type: 'date',
      defaultValue: () => new Date().toISOString(),
      admin: { ...day, hidden: true },
    },
    { name: 'published', type: 'checkbox', defaultValue: false, access: serverOnly, admin: { hidden: true } },
    {
      name: 'emailLog',
      type: 'json',
      admin: { hidden: true },
      access: { ...serverOnly, read: section('announcements') },
    },
  ],
}
