import { APIError, type CollectionConfig, type Field, type PayloadRequest } from 'payload'
import { can, nobody, type Section } from '../access/roles'
import { actionEndpoint } from './endpoint'
import { withContext } from './context'
import { phrase } from './history'

export const ARCHIVABLE: Record<string, Section> = {
  applications: 'applications',
  enquiries: 'enquiries',
  enrollments: 'students',
  students: 'students',
  intakes: 'courses',
  courses: 'courses',
  'content-pages': 'website',
}
/** Not archived. Used by lists, pickers and everything the public website reads. */
export const live = { archivedAt: { exists: false } }

const archivedAt: Field = {
  name: 'archivedAt',
  type: 'date',
  index: true,
  // Only the archive endpoint sets this, so its effects always happen.
  access: { create: nobody, update: nobody },
  admin: { hidden: true },
}

async function setArchived(req: PayloadRequest, collection: string, archived: boolean) {
  if (!can(req.user, ARCHIVABLE[collection]))
    throw new APIError('You don’t have access to this page. Ask a super admin.', 403)
  const cms = req.payload as any
  const id = String(req.routeParams?.id)
  const doc = await cms.findByID({ collection, id, depth: 0, req, overrideAccess: true })
  if (collection === 'content-pages' && doc.slug === 'home')
    throw new APIError('The Home page can’t be archived.', 400)
  if (Boolean(doc.archivedAt) === archived) return { success: true }
  await cms.update({
    collection,
    id,
    depth: 0,
    data: {
      archivedAt: archived ? new Date().toISOString() : null,
      // A page keeps being published or a draft. Only the website stops showing it.
      ...(doc._status ? { _status: doc._status } : {}),
    },
    overrideAccess: true,
    req: withContext(req, {
      archiving: true,
      history: {
        action: `${archived ? 'Archived' : 'Brought back'} ${phrase(collection, doc)}`,
        kind: 'archive',
      },
    }),
  })
  return { success: true }
}

/** BIN-1: these records are archived and never deleted, by anyone. */
export const withArchive = (collection: CollectionConfig): CollectionConfig => ({
  ...collection,
  access: { ...collection.access, delete: nobody },
  fields: [...collection.fields, archivedAt],
  endpoints: [
    ...(collection.endpoints || []),
    ...[true, false].map((archived) => ({
      path: `/:id/${archived ? 'archive' : 'unarchive'}`,
      method: 'post' as const,
      handler: actionEndpoint((req) => setArchived(req, collection.slug, archived)),
    })),
  ],
})
