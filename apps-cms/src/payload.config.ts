import { revalidatePublic } from './lib/revalidate'
import { LegacyContent, LegacyAssets } from './collections/LegacyContent'
import { tumiziEndpoints } from './lib/tumizi'
import { transactionalEmailAdapter } from './lib/email/adapter'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { redirectsPlugin } from '@payloadcms/plugin-redirects'
import { Files } from './collections/Files'
import { Testimonials } from './collections/Testimonials'
import { Clients } from './collections/Clients'
import { TeamMembers } from './collections/TeamMembers'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { ContentPages } from './collections/ContentPages'
import { Courses } from './collections/Courses'
import { Intakes } from './collections/Intakes'
import { SiteSettings } from './globals/SiteSettings'
import { Students } from './collections/Students'
import { Payments } from './collections/Payments'
import { Certificates } from './collections/Certificates'
import { Enquiries } from './collections/Enquiries'
import { Applications } from './collections/Applications'
import { Enrollments } from './collections/Enrollments'
import { CourseResources } from './collections/CourseResources'
import { Announcements } from './collections/Announcements'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  email: transactionalEmailAdapter,
  serverURL: process.env.CMS_URL || 'http://localhost:3001',
  cors: [
    process.env.SITE_URL || 'http://localhost:3000',
    process.env.CMS_URL || 'http://localhost:3001',
  ],
  csrf: [
    process.env.SITE_URL || 'http://localhost:3000',
    process.env.CMS_URL || 'http://localhost:3001',
  ],
  admin: {
    user: Users.slug,
    meta: { titleSuffix: ' — Kenvision CMS', icons: [{ rel: 'icon', url: '/favicon.svg' }] },
    components: {
      views: {
        dashboard: { Component: '/components/admin/KenvisionDashboard#KenvisionDashboard' },
      },
      graphics: { Logo: '/components/admin/Brand#Logo', Icon: '/components/admin/Brand#Icon' },
      beforeLogin: ['/components/admin/Brand#BeforeLogin'],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  endpoints: [...tumiziEndpoints, { path: '/health', method: 'get', handler: async (req) => { await req.payload.count({collection:'users',overrideAccess:true}); return Response.json({status:'ok'}) } }],
  collections: [
    LegacyContent,
    LegacyAssets,
    Files,
    Testimonials,
    Clients,
    TeamMembers,
    Users,
    Media,
    ContentPages,
    Courses,
    Intakes,
    Students,
    Enrollments,
    CourseResources,
    Announcements,
    Payments,
    Certificates,
    Enquiries,
    Applications,
  ].map(collection => ['content-pages','courses','intakes','clients','testimonials','team-members','media','legacy-content','legacy-assets'].includes(collection.slug) ? {...collection,hooks:{...collection.hooks,afterChange:[...(collection.hooks?.afterChange||[]),revalidatePublic],afterDelete:[...(collection.hooks?.afterDelete||[]),revalidatePublic]}} : collection),
  globals: [{...SiteSettings,hooks:{...SiteSettings.hooks,afterChange:[...(SiteSettings.hooks?.afterChange||[]),revalidatePublic]}}],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  sharp,
  plugins: [
    seoPlugin({ collections: ['content-pages', 'courses'], uploadsCollection: 'media' }),
    redirectsPlugin({
      collections: ['content-pages', 'courses'],
      overrides: {
        access: {
          read: () => true,
          create: ({ req }: any) =>
            ['super-admin', 'admin', 'editor'].includes((req.user as any)?.role),
          update: ({ req }: any) =>
            ['super-admin', 'admin', 'editor'].includes((req.user as any)?.role),
          delete: ({ req }: any) => ['super-admin', 'admin'].includes((req.user as any)?.role),
        },
      },
    }),
  ],
})
