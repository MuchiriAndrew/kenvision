import type { CollectionConfig } from 'payload'
import path from 'node:path'
import { readFile } from 'node:fs/promises'
import { activeStudent, hasRole, idOf, isRole } from '../access/roles'
export const Files: CollectionConfig = {
  slug: 'files',
  admin: { group: 'Training', useAsTitle: 'title' },
  access: {
    read: hasRole('admin', 'registrar', 'editor'),
    create: hasRole('admin', 'registrar', 'editor'),
    update: hasRole('admin', 'registrar', 'editor'),
    delete: hasRole('admin'),
  },
  upload: { staticDir: path.resolve(process.cwd(), 'private-files') },
  fields: [{ name: 'title', type: 'text', required: true }],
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
        if (!isRole(req.user, 'admin', 'registrar', 'editor')) {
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
