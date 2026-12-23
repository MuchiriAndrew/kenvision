import type { CollectionConfig, Field, GlobalConfig, PayloadRequest } from 'payload'
import { idOf, isStaff } from '../access/roles'
import { formatDate } from './dates'
import { label, money } from './text'

export type Change = { label: string; from?: string; to?: string }
type Entry = {
  action: string
  kind?: string
  section: string
  record?: { collection: string; id: string | number; title?: string }
  changes?: Change[]
  /** Who did it, when it was not a member of staff. */
  who?: string
}

/** LOG-1: the only way a history entry is written. LOG-2: the collection has no route to change one. */
export async function record(req: PayloadRequest, entry: Entry) {
  const user = req.user as any
  await (req.payload as any).create({
    collection: 'change-history',
    req,
    overrideAccess: true,
    data: {
      action: entry.action.slice(0, 500),
      kind: entry.kind || 'change',
      section: entry.section,
      who: isStaff(user) ? user.id : undefined,
      whoName: entry.who || user?.fullName || user?.email || 'Website',
      recordCollection: entry.record?.collection,
      recordId: entry.record ? String(entry.record.id) : undefined,
      recordTitle: entry.record?.title?.slice(0, 300),
      changes: entry.changes?.length ? entry.changes : undefined,
    },
  })
}

type Described = {
  section: string
  noun: string
  title: (doc: any) => string
  /** "Faith W.’s payment" rather than "the course “CCTV”". */
  person?: boolean
  status?: { field: string; group: string }
  created?: (doc: any) => string
  sentIn?: string
}
export const described: Record<string, Described> = {
  applications: {
    section: 'Applications',
    noun: 'application',
    person: true,
    title: (d) => d.applicantName,
    status: { field: 'status', group: 'application' },
    sentIn: 'Applied for the class',
  },
  payments: {
    section: 'Payments',
    noun: 'payment',
    person: true,
    title: (d) => d.payerName || '',
    status: { field: 'status', group: 'payment' },
    created: (d) =>
      `Recorded ${d.payerName ? `${d.payerName}’s` : 'a'} payment of ${money(d.currency, d.amount)}`,
    sentIn: 'Payment sent in',
  },
  enquiries: {
    section: 'Enquiries',
    noun: 'enquiry',
    person: true,
    title: (d) => d.name,
    status: { field: 'status', group: 'enquiry' },
    sentIn: 'Sent the enquiry',
  },
  courses: { section: 'Courses', noun: 'course', title: (d) => d.title },
  intakes: { section: 'Intakes', noun: 'intake', title: (d) => d.name },
  enrollments: {
    section: 'Enrolments',
    noun: 'enrolment',
    title: (d) => d.studentName || String(d.id),
    person: true,
    status: { field: 'status', group: 'enrolment' },
  },
  students: {
    section: 'Students',
    noun: 'student record',
    person: true,
    title: (d) => d.fullName,
    status: { field: 'status', group: 'student' },
    created: (d) => `Added the student ${d.fullName}`,
  },
  certificates: {
    section: 'Certificates',
    noun: 'certificate',
    title: (d) => d.code,
    status: { field: 'status', group: 'certificate' },
  },
  'course-resources': { section: 'Resources', noun: 'resource', title: (d) => d.title },
  announcements: { section: 'Announcements', noun: 'announcement', title: (d) => d.title },
  'content-pages': { section: 'Pages', noun: 'page', title: (d) => d.title },
  'legacy-content': { section: 'Articles', noun: 'article', title: (d) => d.title },
  media: { section: 'Media', noun: 'photo', title: (d) => d.alt || d.filename },
  files: { section: 'Files', noun: 'file', title: (d) => d.title || d.filename },
  testimonials: {
    section: 'Testimonials',
    noun: 'testimonial',
    person: true,
    title: (d) => d.person,
  },
  clients: { section: 'Clients', noun: 'client', title: (d) => d.name },
  'team-members': { section: 'Team', noun: 'team profile', person: true, title: (d) => d.name },
  users: {
    section: 'Staff access',
    noun: 'account',
    person: true,
    title: (d) => d.fullName || d.email,
  },
  redirects: { section: 'Website settings', noun: 'redirect', title: (d) => d.from },
  'legacy-assets': { section: 'Website settings', noun: 'old file address', title: (d) => d.path },
}
export const phrase = (collection: string, doc: any) => {
  const about = described[collection]
  const title = about.title(doc)
  if (!title) return `a ${about.noun}`
  return about.person ? `${title}’s ${about.noun}` : `the ${about.noun} “${title}”`
}

/** LOG-3 and noise. Nothing here is ever copied into the history. */
const NEVER =
  /^(id|password|salt|hash|sessions|_sid|token.*|.*Token|.*TokenHash|reset.*|confirm-password|loginAttempts|lockUntil|_verif.*|apiKey.*|enableAPIKey|createdAt|updatedAt|emailLog|tumizi|accessLog|bodyHtml|importHash|source.*|sizes|url|thumbnailURL|filesize|width|height|mimeType|focal[XY]|blurhash|folder|attendanceMarks|archivedAt|rejection.*|rejected.*|confirmed(By|At)|notifiedFull)$/

const normal = (field: any, value: any): any => {
  if (value == null || value === '') return null
  if (field.type === 'relationship' || field.type === 'upload') {
    const one = (item: any) =>
      item && typeof item === 'object' && 'relationTo' in item
        ? `${item.relationTo}:${idOf(item.value)}`
        : idOf(item)
    return Array.isArray(value) ? (value.length ? value.map(one) : null) : one(value)
  }
  if (Array.isArray(value)) return value.length ? value : null
  return value
}
const plain = (value: any): any => {
  if (Array.isArray(value)) return value.map(plain)
  if (value && typeof value === 'object') {
    if ('id' in value && ('updatedAt' in value || 'createdAt' in value)) return value.id
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key, item]) => key !== 'id' && item != null)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, item]) => [key, plain(item)]),
    )
  }
  return value
}
const same = (a: any, b: any) => JSON.stringify(plain(a)) === JSON.stringify(plain(b))
const nameOf = (field: any) =>
  typeof field.label === 'string'
    ? field.label
    : field.name.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c: string) => c.toUpperCase())

async function show(req: PayloadRequest, field: any, value: any): Promise<string | undefined> {
  if (value == null) return 'empty'
  switch (field.type) {
    case 'checkbox':
      return value ? 'Yes' : 'No'
    case 'date':
      return formatDate(value)
    case 'number':
      return Number(value).toLocaleString('en-US')
    case 'select': {
      const text = (item: any) => {
        const found = field.options.find((o: any) => (typeof o === 'object' ? o.value : o) === item)
        return typeof found === 'object' ? String(found.label) : String(item)
      }
      return Array.isArray(value) ? value.map(text).join(', ') : text(value)
    }
    case 'relationship':
    case 'upload': {
      if (Array.isArray(value) || Array.isArray(field.relationTo)) return undefined
      const target = (req.payload.collections as any)[field.relationTo]?.config.admin.useAsTitle || 'id'
      const doc: any = await req.payload
        .findByID({
          collection: field.relationTo,
          id: value,
          depth: 0,
          overrideAccess: true,
          disableErrors: true,
          req,
        })
        .catch(() => null)
      return doc ? String(doc[target] || doc.filename || value) : String(value)
    }
    case 'text':
    case 'email':
    case 'textarea': {
      const text = Array.isArray(value) ? value.join(', ') : String(value)
      return text.length > 80 || text.includes('\n') ? undefined : text
    }
    default:
      return undefined
  }
}

/** LOG-5: short values are kept as they were and are. Long ones only say that they changed. */
export async function compare(
  req: PayloadRequest,
  fields: Field[],
  before: any,
  after: any,
): Promise<Change[]> {
  const changes: Change[] = []
  for (const field of fields as any[]) {
    if (field.type === 'tabs') {
      for (const tab of field.tabs)
        changes.push(
          ...(await compare(
            req,
            tab.fields,
            tab.name ? before?.[tab.name] : before,
            tab.name ? after?.[tab.name] : after,
          )),
        )
      continue
    }
    if (field.type === 'ui' || field.virtual) continue
    if (['group', 'row', 'collapsible'].includes(field.type)) {
      if (field.name && NEVER.test(field.name)) continue
      if (field.name && after?.[field.name] === undefined) continue
      changes.push(
        ...(await compare(
          req,
          field.fields,
          field.name ? before?.[field.name] : before,
          field.name ? after?.[field.name] : after,
        )),
      )
      continue
    }
    // A value this person may not read comes back undefined. That is not a change.
    if (!field.name || NEVER.test(field.name) || after?.[field.name] === undefined) continue
    const from = normal(field, before?.[field.name])
    const to = normal(field, after[field.name])
    if (same(from, to) || (field.type === 'checkbox' && !from && !to)) continue
    const [was, is] = [await show(req, field, from), await show(req, field, to)]
    changes.push(
      was === undefined || is === undefined
        ? { label: nameOf(field) }
        : { label: nameOf(field), from: was, to: is },
    )
  }
  return changes
}

/** What to say for one operation, when its caller knows better than the field changes do. */
export type Told = false | { action: string; kind?: string; changes?: Change[]; who?: string }

export const withHistory = (collection: CollectionConfig): CollectionConfig => {
  const about = described[collection.slug]
  if (!about) return collection
  return {
    ...collection,
    hooks: {
      ...collection.hooks,
      afterChange: [
        ...(collection.hooks?.afterChange || []),
        async ({ collection: config, doc, operation, previousDoc, req }) => {
          const told = req.context?.history as Told | undefined
          if (told === false) return doc
          const title = about.title(doc)
          const base = {
            section:
              collection.slug === 'users' && doc.role === 'student' ? 'Students' : about.section,
            record: { collection: collection.slug, id: doc.id, title },
          }
          if (told) {
            await record(req, { ...base, ...told })
            return doc
          }
          if (operation === 'create') {
            const outside = about.sentIn && !isStaff(req.user)
            await record(req, {
              ...base,
              kind: 'create',
              action: outside
                ? about.sentIn!
                : about.created?.(doc) || `Added ${phrase(collection.slug, doc)}`,
              who: outside ? title || 'Website' : undefined,
            })
            return doc
          }
          const changes = await compare(req, config.fields, previousDoc, doc)
          if (!changes.length) return doc
          const field = about.status?.field
          const moved = field && previousDoc?.[field] !== doc[field]
          await record(req, {
            ...base,
            kind: moved ? 'status' : 'change',
            action: moved
              ? `Changed ${phrase(collection.slug, doc)} from ${label(about.status!.group, previousDoc?.[field])} to ${label(about.status!.group, doc[field])}`
              : `Changed ${phrase(collection.slug, doc)}`,
            changes,
          })
          return doc
        },
      ],
      afterDelete: [
        ...(collection.hooks?.afterDelete || []),
        async ({ doc, id, req }) => {
          await record(req, {
            action: `Deleted ${phrase(collection.slug, doc)}`,
            kind: 'delete',
            section: about.section,
            record: { collection: collection.slug, id, title: about.title(doc) },
          })
          return doc
        },
      ],
    },
  }
}
export const withGlobalHistory = (global: GlobalConfig, section: string): GlobalConfig => ({
  ...global,
  hooks: {
    ...global.hooks,
    afterChange: [
      ...(global.hooks?.afterChange || []),
      async ({ doc, global: config, previousDoc, req }) => {
        const changes = await compare(req, config.fields, previousDoc, doc)
        if (changes.length)
          await record(req, {
            action: `Changed the ${section.toLowerCase()}`,
            section,
            record: { collection: global.slug, id: global.slug, title: section },
            changes,
          })
        return doc
      },
    ],
  },
})
