import type { Where } from 'payload'
import { formatDate, formatWhen } from '../../../lib/dates'
import { label, LABELS, money } from '../../../lib/text'

/** One list: its columns, what the search looks in, and the filters above the table. */
export type Filter = { value: string; label: string; where?: Where }
export type Spec = {
  columns: string[]
  /** One text for each column. The first opens the record. A last column called Status is shown as a chip. */
  cells: (doc: any) => string[]
  search: string[]
  sort: string
  depth?: number
  /** Always applied, to leave out what is not for staff. */
  where?: Where
  filters?: Filter[]
  /** Filters made from the values that are in use. */
  filterBy?: string
  /** For a status that is worked out and not stored. */
  worked?: (doc: any) => string
}
const statuses = (group: string, field = 'status', same: Record<string, string[]> = {}): Filter[] =>
  Object.entries(LABELS[group])
    .filter(([value]) => !Object.values(same).some((others) => others.includes(value)))
    .map(([value, text]) => ({
      value,
      label: text,
      where: { [field]: { in: [value, ...(same[value] || [])] } },
    }))
const shown = (field: string, on = 'On website'): Filter[] => [
  { value: 'on', label: on, where: { [field]: { equals: true } } },
  { value: 'draft', label: 'Draft', where: { [field]: { not_equals: true } } },
]
const name = (value: any, field: string, none = '') => (value && typeof value === 'object' ? value[field] : '') || none
const NONE = 'Not set'

export const SPECS: Record<string, Spec> = {
  applications: {
    columns: ['Applicant', 'Intake', 'Applied', 'Status'],
    cells: (d) => [d.applicantName, name(d.intake, 'name', 'No class'), formatDate(d.createdAt), label('application', d.status)],
    search: ['applicantName', 'email', 'phone', 'reference', 'mpesaCode', 'intake.name'],
    sort: '-createdAt',
    depth: 1,
    filters: statuses('application'),
  },
  payments: {
    columns: ['Student', 'Intake', 'Method', 'Amount', 'Status'],
    cells: (d) => [
      d.payerName || 'Unknown payer',
      name(d.intake, 'name', 'No class'),
      d.method || '',
      money(d.currency, d.amount),
      label('payment', d.status),
    ],
    search: ['payerName', 'mpesaCode', 'reference', 'intake.name'],
    sort: '-createdAt',
    depth: 1,
    filters: statuses('payment', 'status', { confirmed: ['paid'], rejected: ['failed'] }).filter((f) => f.value !== 'refunded'),
  },
  enquiries: {
    columns: ['From', 'Type', 'Received', 'Status'],
    cells: (d) => [d.name, label('enquiryType', d.type || 'general'), formatDate(d.createdAt), label('enquiry', d.status)],
    search: ['name', 'organization', 'email', 'phone', 'topic'],
    sort: '-createdAt',
    filters: statuses('enquiry'),
  },
  courses: {
    columns: ['Course', 'Category', 'Usual fee', 'Status'],
    cells: (d) => [d.title, d.category || NONE, d.fee == null ? NONE : money('KES', d.fee), d.active ? 'On website' : 'Draft'],
    search: ['title', 'category'],
    sort: 'title',
    filterBy: 'category',
  },
  intakes: {
    columns: ['Intake', 'Starts', 'Places taken', 'Fee', 'Status'],
    cells: (d) => [
      d.name,
      formatDate(d.startsAt) || NONE,
      d.seatLimit ? `${d.seatsTaken} of ${d.seatLimit}` : String(d.seatsTaken),
      d.fee == null ? NONE : money(d.currency, d.fee),
      label('intake', d.state),
    ],
    search: ['name', 'code', 'venue'],
    sort: 'startsAt',
    filters: Object.entries(LABELS.intake).map(([value, text]) => ({ value, label: text })),
    worked: (d) => d.state,
  },
  enrollments: {
    columns: ['Student', 'Intake', 'Came from', 'Status'],
    cells: (d) => [
      d.studentName || name(d.student, 'fullName', 'Unknown student'),
      name(d.intake, 'name', 'No class'),
      label('enrolmentSource', d.source),
      label('enrolment', d.status),
    ],
    search: ['studentName', 'intake.name'],
    sort: '-createdAt',
    depth: 1,
    filters: statuses('enrolment'),
  },
  students: {
    columns: ['Student', 'Country', 'Student number', 'Portal', 'Status'],
    cells: (d) => [
      d.fullName,
      d.country || NONE,
      d.studentNumber || NONE,
      label('portal', d.access?.portalAccess || 'none'),
      label('student', d.status),
    ],
    search: ['fullName', 'email', 'phone', 'studentNumber', 'country'],
    sort: '-createdAt',
    filters: statuses('student'),
  },
  certificates: {
    columns: ['Student', 'Course', 'Issued', 'Status'],
    cells: (d) => [
      d.studentName || name(d.student, 'fullName', 'Unknown student'),
      name(d.course, 'title', 'No course'),
      formatDate(d.issuedAt),
      label('certificate', d.status),
    ],
    search: ['studentName', 'code', 'course.title'],
    sort: '-issuedAt',
    depth: 1,
    filters: statuses('certificate'),
  },
  'course-resources': {
    columns: ['Title', 'Course', 'Type', 'Status'],
    cells: (d) => [d.title, name(d.course, 'title', 'No course'), label('resourceType', d.resourceType), d.published ? 'In portal' : 'Draft'],
    search: ['title', 'course.title'],
    sort: 'title',
    depth: 1,
    filters: shown('published', 'In portal'),
  },
  announcements: {
    columns: ['Title', 'Sent to', 'Date', 'Status'],
    cells: (d) => [
      d.title,
      d.audience === 'intake'
        ? name(d.intake, 'name', 'One intake')
        : d.audience === 'course'
          ? name(d.course, 'title', 'One course')
          : 'All students',
      formatDate(d.postedAt || d.createdAt),
      d.published ? 'Sent' : 'Draft',
    ],
    search: ['title', 'message'],
    sort: '-createdAt',
    depth: 1,
    filters: shown('published', 'Sent'),
  },
  'content-pages': {
    columns: ['Page', 'Web address', 'Updated', 'Status'],
    cells: (d) => [
      d.title,
      d.slug === 'home' ? '/' : `/${d.slug || ''}`,
      formatDate(d.updatedAt),
      d._status === 'published' ? 'On website' : 'Draft',
    ],
    search: ['title', 'slug'],
    sort: 'title',
    // Drafts left over from building the website. Nobody can visit or edit them as a page.
    where: { or: [{ _status: { equals: 'published' } }, { renderMode: { not_equals: 'prototype' } }] },
    filters: [
      { value: 'on', label: 'On website', where: { _status: { equals: 'published' } } },
      { value: 'draft', label: 'Draft', where: { _status: { not_equals: 'published' } } },
    ],
  },
  'legacy-content': {
    columns: ['Title', 'Type', 'Updated', 'Status'],
    cells: (d) => [d.title, label('article', d.template), formatDate(d.updatedAt), d.published ? 'On website' : 'Draft'],
    search: ['title', 'path'],
    sort: '-updatedAt',
    where: { template: { not_equals: 'topic' } },
    filters: statuses('article', 'template'),
  },
  testimonials: {
    columns: ['Person', 'Organisation', 'Status'],
    cells: (d) => [d.person, d.organization || '', d.published ? 'On website' : 'Draft'],
    search: ['person', 'organization', 'quote'],
    sort: 'sortOrder',
    filters: shown('published'),
  },
  clients: {
    columns: ['Client', 'Website', 'Status'],
    cells: (d) => [d.name, d.url || '', d.published ? 'On website' : 'Draft'],
    search: ['name', 'url'],
    sort: 'sortOrder',
    filters: shown('published'),
  },
  'team-members': {
    columns: ['Name', 'Role', 'Status'],
    cells: (d) => [d.name, d.role || '', d.published ? 'On website' : 'Draft'],
    search: ['name', 'role'],
    sort: 'sortOrder',
    filters: shown('published'),
  },
  'change-history': {
    columns: ['What happened', 'Who', 'When', 'Section'],
    cells: (d) => [d.action, d.whoName, formatWhen(d.createdAt), d.section],
    search: ['action', 'whoName', 'recordTitle'],
    sort: '-createdAt',
    filterBy: 'section',
  },
}
