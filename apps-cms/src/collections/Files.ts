import path from 'node:path'
import { readFile } from 'node:fs/promises'
import type { CollectionConfig, PayloadRequest } from 'payload'
import { activeStudent, can, isStaff, type Section } from '../access/roles'
import { needed } from '../lib/fields'

/** Private files. Which staff may open one depends on what it is for. */
const PURPOSES: Record<string, Section> = {
  resource: 'resources',
  receipt: 'payments',
  certificate: 'certificates',
}
const purposes = (req: PayloadRequest) =>
  Object.keys(PURPOSES).filter((purpose) => can(req.user, PURPOSES[purpose]))
const mine = ({ req }: { req: PayloadRequest }) => {
  const list = purposes(req)
  return list.length > 0 && { purpose: { in: list } }
}

export const Files: CollectionConfig = {
  slug: 'files',
  labels: { singular: 'File', plural: 'Files' },
  admin: { group: 'Training', useAsTitle: 'title' },
  access: {
    read: mine,
    create: ({ req }) => purposes(req).length > 0,
    update: mine,
    delete: ({ req }) => can(req.user, 'resources') && { purpose: { equals: 'resource' } },
  },
  upload: { staticDir: path.resolve(process.cwd(), 'private-files') },
  fields: [
    { name: 'title', type: 'text', label: 'Title', required: true, ...needed('Add a title') },
    {
      name: 'purpose',
      type: 'select',
      index: true,
      options: Object.keys(PURPOSES),
      defaultValue: ({ req }: any) => (req && purposes(req)[0]) || 'resource',
      access: { update: () => false },
      admin: { hidden: true },
    },
  ],
  endpoints: [
    {
      path: '/:id/download',
      method: 'get',
      handler: async (req) => {
        if (!req.user) return Response.json({ error: 'Sign in required' }, { status: 401 })
        const file: any = await req.payload.findByID({
          collection: 'files' as any,
          id: String(req.routeParams?.id),
          overrideAccess: true,
          req,
        })
        if (isStaff(req.user)) {
          if (!can(req.user, PURPOSES[file.purpose || 'resource']))
            return Response.json({ error: 'File not available to your account' }, { status: 403 })
        } else {
          const student = await activeStudent(req)
          if (!student) return Response.json({ error: 'Portal access denied' }, { status: 403 })
          const resources: any = await req.payload.find({
            collection: 'course-resources',
            where: { file: { equals: file.id } },
            overrideAccess: false,
            req,
            depth: 0,
            limit: 1,
          })
          const certs: any = student.access?.canDownloadCertificates
            ? await req.payload.find({
                collection: 'certificates',
                where: {
                  and: [
                    { student: { equals: student.id } },
                    { certificateFile: { equals: file.id } },
                    { status: { equals: 'valid' } },
                  ],
                },
                overrideAccess: false,
                req,
                limit: 1,
              })
            : { docs: [] }
          if (!resources.docs.length && !certs.docs.length)
            return Response.json({ error: 'File not available to your account' }, { status: 403 })
        }
        const filename = path.basename(file.filename || '')
        if (!filename) return Response.json({ error: 'File missing' }, { status: 404 })
        const bytes = await readFile(path.resolve(process.cwd(), 'private-files', filename))
        return new Response(bytes, {
          headers: {
            'content-type': file.mimeType || 'application/octet-stream',
            'content-disposition': `attachment; filename="${filename.replaceAll('"', '')}"`,
            'cache-control': 'private, no-store',
          },
        })
      },
    },
  ],
}
