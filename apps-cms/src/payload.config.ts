import { revalidatePublic } from './lib/revalidate'
import { superOnly } from './access/roles'
import { ARCHIVABLE, withArchive } from './lib/archive'
import { cmsEndpoints, hideExtraSeo, withScreens } from './lib/cms'
import { withGlobalHistory, withHistory } from './lib/history'
import { staffEndpoints } from './lib/staff'
import { Attendance } from './collections/Attendance'
import { ChangeHistory } from './collections/ChangeHistory'
import { Notifications } from './collections/Notifications'
import { StaffInvitations } from './collections/StaffInvitations'
import { StaffPhotos } from './collections/StaffPhotos'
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

/** What the website shows. Changing any of it refreshes the website's own copy. */
const PUBLIC = [
  'content-pages',
  'courses',
  'intakes',
  'clients',
  'testimonials',
  'team-members',
  'media',
  'legacy-content',
  'legacy-assets',
]

export default buildConfig({
  i18n: {
    translations: {
      en: {
        authentication: {
          forgotPasswordQuestion: 'Forgot your password?',
          login: 'Sign in',
        },
        fields: {
          chooseFromExisting: 'Pick one already uploaded',
          searchForBlock: 'Search for a section',
        },
        general: {
          createNew: 'Choose a file',
          nothingFound: 'Page not found',
          submitting: 'Saving…',
          successfullyCreated: 'Saved',
          updatedSuccessfully: 'Saved',
          sorryNotFound: 'It may have been removed, or you don’t have access to it. Ask a super admin.',
        },
      },
    },
  },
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
        account: { Component: '/components/admin/profile/Profile#Profile' },
        reports: { Component: '/components/admin/reports/Reports#Reports', path: '/reports' },
        notifications: {
          Component: '/components/admin/notifications/Notifications#Notifications',
          path: '/notifications',
        },
        settings: { Component: '/components/admin/settings/Settings#Settings', path: '/settings' },
        staff: { Component: '/components/admin/staff/Staff#Staff', path: '/staff' },
        history: { Component: '/components/admin/history/History#History', path: '/history' },
        join: { Component: '/components/admin/staff/Join#Join', path: '/join' },
        confirmEmail: {
          Component: '/components/admin/staff/ConfirmEmail#ConfirmEmail',
          path: '/confirm-email',
        },
      },
      Nav: '/components/admin/frame/Frame#Frame',
      graphics: { Logo: '/components/admin/Brand#Logo', Icon: '/components/admin/Brand#Icon' },
      beforeLogin: ['/components/admin/Brand#BeforeLogin'],
      afterLogin: ['/components/admin/Brand#AfterLogin'],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  hooks: {
    afterError: [
      // The built app holds two copies of Payload, so it does not recognise the mistakes our own hooks report
      // and leaves out which fields they belong to. The forms need that. (Class names are shortened in the build too.)
      ({ error, result }: any) =>
        Array.isArray(error?.data?.errors) && !result?.errors?.[0]?.data
          ? { response: { errors: [{ name: 'ValidationError', message: error.message, data: error.data }] } }
          : undefined,
    ],
  },
  endpoints: [
    ...tumiziEndpoints,
    ...cmsEndpoints,
    ...staffEndpoints,
    {
      path: '/health',
      method: 'get',
      handler: async (req) => {
        await req.payload.count({ collection: 'users', overrideAccess: true })
        return Response.json({ status: 'ok' })
      },
    },
  ],
  collections: [
    ...[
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
    ].map((collection) => {
      const archivable = ARCHIVABLE[collection.slug] ? withArchive(collection) : collection
      const screens = withScreens(withHistory(archivable))
      return PUBLIC.includes(collection.slug)
        ? {
            ...screens,
            hooks: {
              ...screens.hooks,
              afterChange: [...(screens.hooks?.afterChange || []), revalidatePublic],
              afterDelete: [...(screens.hooks?.afterDelete || []), revalidatePublic],
            },
          }
        : screens
    }),
    ChangeHistory,
    Notifications,
    Attendance,
    StaffInvitations,
    StaffPhotos,
  ],
  globals: [
    withGlobalHistory(
      {
        ...SiteSettings,
        hooks: {
          ...SiteSettings.hooks,
          afterChange: [...(SiteSettings.hooks?.afterChange || []), revalidatePublic],
        },
      },
      'Website settings',
    ),
  ],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    // The database only changes through src/migrations. Run `pnpm payload migrate` after pulling new ones.
    push: false,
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
        // STAFF-4: set up in Website settings.
        admin: { hidden: true },
        access: { read: () => true, create: superOnly, update: superOnly, delete: superOnly },
        hooks: withHistory({
          slug: 'redirects',
          fields: [],
          hooks: { afterChange: [revalidatePublic], afterDelete: [revalidatePublic] },
        }).hooks,
      },
    }),
    hideExtraSeo,
  ],
})
