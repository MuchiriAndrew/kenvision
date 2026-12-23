import type { CollectionConfig, Config, Endpoint, Field, PayloadRequest, Plugin } from 'payload'
import { APIError } from 'payload'
import { can, isStaff, isSuper } from '../access/roles'
import { NO_ACCESS } from './admissions'
import { actionEndpoint } from './endpoint'
import { sideColumn } from './fields'
import { markRead } from './notify'
import { downloadReport } from './reports'

const LISTS = [
  'applications',
  'payments',
  'enquiries',
  'courses',
  'intakes',
  'enrollments',
  'students',
  'certificates',
  'course-resources',
  'announcements',
  'content-pages',
  'legacy-content',
  'testimonials',
  'clients',
  'team-members',
]
/** Above the fields: what to fix, and which fields are needed. Tabs show one page each, so each has its own. */
const top = (number: number, note = true): Field => ({
  name: `top${number}`,
  type: 'ui',
  admin: {
    disableListColumn: true,
    components: { Field: { path: '/components/admin/form/Top#Top', clientProps: { note } } },
  },
})
const withTop = (fields: Field[], note: boolean): Field[] =>
  fields.some((field) => field.type === 'tabs')
    ? fields.map((field) =>
        field.type === 'tabs'
          ? {
              ...field,
              tabs: field.tabs.map((tab, index) => ({
                ...tab,
                fields: [top(index, tab.label !== 'Class list'), ...tab.fields],
              })),
            }
          : field,
      )
    : [top(0, note), ...fields]
/** Gives a collection the shared list, the form's heading and Save button, and the side column. */
export const withScreens = (collection: CollectionConfig): CollectionConfig => {
  if (collection.admin?.hidden === true) return collection
  const own = LISTS.includes(collection.slug)
  const form = '/components/admin/form'
  return {
    ...collection,
    disableDuplicate: true,
    admin: {
      ...collection.admin,
      hideAPIURL: true,
      components: {
        ...collection.admin?.components,
        edit: {
          ...collection.admin?.components?.edit,
          beforeDocumentControls: [`${form}/Header#Header`],
          SaveButton: `${form}/Save#Save`,
          ...(collection.versions
            ? { PublishButton: `${form}/Save#Save`, SaveDraftButton: `${form}/Save#SaveDraft` }
            : {}),
        },
        ...(own
          ? { views: { list: { Component: '/components/admin/list/List#List' } } }
          : collection.slug === 'media'
            ? { views: { list: { Component: '/components/admin/list/Photos#Photos' } } }
            : {}),
      },
    },
    fields: [
      ...withTop(collection.fields, collection.slug !== 'enquiries'),
      ...(own || collection.slug === 'media' ? [sideColumn] : []),
    ],
  }
}

/** The search plugin adds a second set of search fields. They stay stored and are not shown twice. */
export const hideExtraSeo: Plugin = (config: Config) => ({
  ...config,
  collections: config.collections?.map((collection) => ({
    ...collection,
    fields: collection.fields.map((field) =>
      'name' in field && field.name === 'meta'
        ? ({ ...field, admin: { ...field.admin, hidden: true } } as Field)
        : field,
    ),
  })),
})

/** LOG-4: one record's own changes, for anyone who may open the record. */
const recordHistory = async (req: PayloadRequest) => {
  const { collection, id } = req.routeParams as { collection: string; id: string }
  if (!isStaff(req.user) || !(collection in req.payload.collections)) throw new APIError(NO_ACCESS, 403)
  // D6: staff who only look students up by name do not see the details in their changes.
  if (collection === 'students' && !can(req.user, 'students')) throw new APIError(NO_ACCESS, 403)
  // Refuses when the record itself may not be read.
  if (!isSuper(req.user))
    await (req.payload as any).findByID({ collection, id, depth: 0, overrideAccess: false, req })
  const limit = req.query.all ? 200 : 6
  const { docs, totalDocs } = await (req.payload as any).find({
    collection: 'change-history',
    where: { and: [{ recordCollection: { equals: collection } }, { recordId: { equals: String(id) } }] },
    sort: '-createdAt',
    limit,
    depth: 0,
    overrideAccess: true,
    req,
  })
  return {
    total: totalDocs,
    changes: docs.map((doc: any) => ({
      id: doc.id,
      action: doc.action,
      who: doc.whoName,
      at: doc.createdAt,
      details: doc.changes || [],
    })),
  }
}
export const cmsEndpoints: Endpoint[] = [
  { path: '/record-history/:collection/:id', method: 'get', handler: actionEndpoint(recordHistory) },
  { path: '/reports/download', method: 'get', handler: downloadReport },
  {
    path: '/notifications-read',
    method: 'post',
    handler: actionEndpoint(async (req, body) => {
      if (!isStaff(req.user)) throw new APIError(NO_ACCESS, 403)
      return markRead(req, body.id)
    }),
  },
]
