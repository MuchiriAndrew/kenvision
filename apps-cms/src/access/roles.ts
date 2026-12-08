import type { Access, PayloadRequest, Where } from 'payload'
export const roleOf = (user: any) => (user?.role === 'admin' ? 'super-admin' : user?.role)
export const isRole = (user: any, ...roles: string[]) =>
  roles.map((r) => (r === 'admin' ? 'super-admin' : r)).includes(roleOf(user))
export const hasRole =
  (...roles: string[]): Access =>
  ({ req }) =>
    isRole(req.user, ...roles)
export const staff = hasRole('super-admin', 'registrar', 'finance', 'editor')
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
    doc.access?.portalAccess === 'active' &&
    (!doc.access.accessExpiresAt || new Date(doc.access.accessExpiresAt).getTime() > Date.now())
    ? doc
    : null
}
export const ownRecordOrRole =
  (field: string, ...roles: string[]): Access =>
  async ({ req }) => {
    if (isRole(req.user, ...roles)) return true
    const student = await activeStudent(req)
    return student ? { [field]: { equals: student.id } } : false
  }
export const enrolledCourseAccess: Access = async ({ req }) => {
  if (isRole(req.user, 'super-admin', 'editor', 'registrar')) return true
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
