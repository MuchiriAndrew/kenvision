import type { Access, PayloadRequest, Where } from 'payload'
export const roleOf = (user: any) => (user?.role === 'admin' ? 'super-admin' : user?.role)
/** STAFF-6: someone removed from the CMS keeps their account, so old records keep their name, but can do nothing. */
export const isRole = (user: any, ...roles: string[]) =>
  !user?.removedAt &&
  roles.map((r) => (r === 'admin' ? 'super-admin' : r)).includes(roleOf(user))
export const hasRole =
  (...roles: string[]): Access =>
  ({ req }) =>
    isRole(req.user, ...roles)

/** What each person can open. The order is the one in docs/cms-redesign/spec/fields.json. */
export const SECTIONS = [
  { value: 'applications', label: 'Applications' },
  { value: 'payments', label: 'Payments' },
  { value: 'enquiries', label: 'Enquiries' },
  { value: 'courses', label: 'Courses and intakes' },
  { value: 'students', label: 'Students and enrolments' },
  { value: 'certificates', label: 'Certificates' },
  { value: 'announcements', label: 'Announcements' },
  { value: 'resources', label: 'Resources' },
  { value: 'website', label: 'Website content' },
  { value: 'reports', label: 'Reports' },
] as const
export type Section = (typeof SECTIONS)[number]['value']
/** STAFF-2: roles are starting points. Ticks saved on the person win over these. */
export const ROLE_SECTIONS: Record<string, Section[]> = {
  registrar: [
    'applications',
    'enquiries',
    'courses',
    'students',
    'certificates',
    'announcements',
    'resources',
  ],
  finance: ['applications', 'payments', 'reports'],
  editor: ['enquiries', 'website'],
}
export const ROLE_LABELS: Record<string, string> = {
  'super-admin': 'Super admin',
  registrar: 'Registrar',
  finance: 'Finance',
  editor: 'Editor',
  custom: 'Custom',
  student: 'Student',
}
export const isSuper = (user: any) => isRole(user, 'super-admin')
export const isStaff = (user: any) =>
  isRole(user, 'super-admin', 'registrar', 'finance', 'editor', 'custom')
export const sectionsOf = (user: any): Section[] => {
  if (!isStaff(user)) return []
  if (isSuper(user)) return SECTIONS.map((section) => section.value)
  // An account from before the ticks has none saved, and Payload reads that back as an empty list.
  // Someone who may open nothing has the role "custom", so the two cannot be confused.
  return user.sections?.length ? user.sections : ROLE_SECTIONS[roleOf(user)] || []
}
/** True when this person can open at least one of the sections. */
export const can = (user: any, ...sections: Section[]) => {
  const mine = sectionsOf(user)
  return sections.some((section) => mine.includes(section))
}
export const hasSection =
  (...sections: Section[]): Access =>
  ({ req }) =>
    can(req.user, ...sections)
export const superOnly: Access = ({ req }) => isSuper(req.user)
export const nobody = () => false
export const staff: Access = ({ req }) => isStaff(req.user)
export const authenticated: Access = ({ req }) => Boolean(req.user)
export const idOf = (value: any): string | number | undefined =>
  value && typeof value === 'object' ? value.id : value
export const activeStudent = async (req: PayloadRequest) => {
  if (roleOf(req.user) !== 'student') return null
  const id = idOf((req.user as any)?.student)
  if (id == null) return null
  const doc: any = await req.payload.findByID({
    collection: 'students',
    id,
    depth: 0,
    overrideAccess: true,
    req,
  })
  return doc.status !== 'suspended' &&
    !doc.archivedAt &&
    doc.access?.portalAccess === 'active' &&
    (!doc.access.accessExpiresAt || new Date(doc.access.accessExpiresAt).getTime() > Date.now())
    ? doc
    : null
}
export const ownRecordOrSection =
  (field: string, ...sections: Section[]): Access =>
  async ({ req }) => {
    if (can(req.user, ...sections)) return true
    const student = await activeStudent(req)
    return student ? { [field]: { equals: student.id } } : false
  }
export const enrolledCourseAccess: Access = async ({ req }) => {
  if (can(req.user, 'resources')) return true
  const student = await activeStudent(req)
  if (!student) return false
  const courses = (student.access?.courses || []).map(idOf)
  const extras = (student.access?.extraResources || []).map(idOf)
  return {
    and: [
      { published: { equals: true } },
      { or: [{ course: { in: courses } }, { id: { in: extras } }] },
    ],
  } as Where
}
