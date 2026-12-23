import type { Where } from 'payload'
import type { Section } from '../../../access/roles'
import { WAITING } from '../../../lib/attention'
import type { IconName } from './Icon'

type MenuEntry = {
  id: IconName
  label: string
  collection?: string
  /** One of our own pages. */
  path?: string
  /** Who may open one of our own pages. A collection says this for itself. */
  section?: Section
  /** Records that wait for someone. Shown as a count beside the link. */
  waiting?: Where
  superAdminOnly?: boolean
}

/** The side menu, in the order set by docs/cms-redesign/spec/02-screens.md. */
export const menu: { id: string; label: string | null; items: MenuEntry[] }[] = [
  {
    id: 'top',
    label: null,
    items: [
      { id: 'dashboard', label: 'Dashboard' },
      { id: 'reports', label: 'Reports', path: '/reports', section: 'reports' },
    ],
  },
  {
    id: 'admissions',
    label: 'Admissions',
    items: [
      {
        id: 'applications',
        label: 'Applications',
        collection: 'applications',
        waiting: WAITING.applications,
      },
      {
        id: 'payments',
        label: 'Payments',
        collection: 'payments',
        waiting: WAITING.payments,
      },
      {
        id: 'enquiries',
        label: 'Enquiries',
        collection: 'enquiries',
        waiting: WAITING.enquiries,
      },
    ],
  },
  {
    id: 'training',
    label: 'Training',
    items: [
      { id: 'courses', label: 'Courses', collection: 'courses' },
      { id: 'intakes', label: 'Intakes', collection: 'intakes' },
      { id: 'enrolments', label: 'Enrolments', collection: 'enrollments' },
      { id: 'students', label: 'Students', collection: 'students' },
      { id: 'certificates', label: 'Certificates', collection: 'certificates' },
      { id: 'resources', label: 'Resources', collection: 'course-resources' },
      { id: 'announcements', label: 'Announcements', collection: 'announcements' },
    ],
  },
  {
    id: 'website',
    label: 'Website',
    items: [
      { id: 'pages', label: 'Pages', collection: 'content-pages' },
      { id: 'articles', label: 'Articles', collection: 'legacy-content' },
      { id: 'media', label: 'Media', collection: 'media' },
      { id: 'testimonials', label: 'Testimonials', collection: 'testimonials' },
      { id: 'clients', label: 'Clients', collection: 'clients' },
      { id: 'team', label: 'Team', collection: 'team-members' },
    ],
  },
  {
    id: 'admin',
    label: 'Admin',
    items: [
      { id: 'settings', label: 'Website settings', path: '/settings', superAdminOnly: true },
      { id: 'staff', label: 'Staff access', path: '/staff', superAdminOnly: true },
      { id: 'history', label: 'Change history', path: '/history', superAdminOnly: true },
    ],
  },
]

export type VisibleItem = { id: IconName; label: string; href: string; count: number }
export type VisibleGroup = { id: string; label: string | null; items: VisibleItem[] }

export const isCurrent = (pathname: string, href: string, home: string) =>
  href === home ? pathname === home : pathname === href || pathname.startsWith(`${href}/`)

export const initialsOf = (name?: string | null, email?: string | null) => {
  const words = (name || '').trim().split(/\s+/).filter(Boolean)
  const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0]?.slice(0, 2)
  return (letters || email?.slice(0, 2) || '').toUpperCase()
}

/** UI-1: what each person's menu and theme were last set to. Kept in Payload's preferences. */
export const FRAME_PREFERENCE = 'kenvision-frame'
export type ThemeChoice = 'light' | 'dark' | 'auto'
export type FramePreference = { closed?: string[]; theme?: ThemeChoice }
