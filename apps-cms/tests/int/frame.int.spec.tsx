import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  autoMode: false as boolean | undefined,
  pathname: '/admin',
  setPreference: vi.fn(),
  setTheme: vi.fn(),
  theme: 'light',
}))
vi.mock('next/navigation', () => ({ usePathname: () => state.pathname }))
vi.mock('@payloadcms/ui', () => ({
  Link: ({ prefetch: _, ...props }: Record<string, unknown>) => <a {...props} />,
  usePreferences: () => ({ setPreference: state.setPreference }),
  useTheme: () => state,
}))
import { Frame } from '../../src/components/admin/frame/Frame'
import { FrameClient } from '../../src/components/admin/frame/FrameClient'
import { initialsOf, isCurrent, type FramePreference } from '../../src/components/admin/frame/menu'

const groups = [
  { id: 'top', label: null, items: [item('dashboard', 'Dashboard', '/admin', 0)] },
  {
    id: 'admissions',
    label: 'Admissions',
    items: [
      item('applications', 'Applications', '/admin/collections/applications', 3),
      item('payments', 'Payments', '/admin/collections/payments', 2),
    ],
  },
]
function item(id: 'dashboard' | 'applications' | 'payments', label: string, href: string, count: number) {
  return { id, label, href, count }
}
let person = 0
const show = (preference: FramePreference = {}, userID = String(++person)) => (
  <FrameClient
    adminRoute="/admin"
    groups={groups}
    initials="WK"
    preference={preference}
    siteURL="https://example.test"
    unread={0}
    userID={userID}
  />
)

beforeEach(() => {
  Object.assign(state, { autoMode: false, pathname: '/admin', theme: 'light' })
  state.setPreference.mockClear()
  state.setTheme.mockClear()
})
afterEach(cleanup)

describe('UI-1: the CMS remembers the menu and the theme', () => {
  it('saves a closed group and opens the menu the same way next time', () => {
    render(show())
    fireEvent.click(screen.getByRole('button', { name: 'Admissions' }))
    expect(state.setPreference).toHaveBeenCalledWith('kenvision-frame', { closed: ['admissions'] })
    cleanup()
    render(show({ closed: ['admissions'] }))
    expect(screen.getByRole('button', { name: /Admissions/ }).getAttribute('aria-expanded')).toBe(
      'false',
    )
  })
  it('applies the saved theme without saving the old one over it', () => {
    const { rerender } = render(show({ theme: 'dark' }, 'theme-1'))
    expect(state.setTheme).toHaveBeenCalledWith('dark')
    state.theme = 'dark'
    rerender(show({ theme: 'dark' }, 'theme-1'))
    expect(state.setPreference).not.toHaveBeenCalled()
  })
  it('saves a new choice and keeps the closed groups', () => {
    const saved = { closed: ['admissions'], theme: 'light' } as const
    const preference = { closed: [...saved.closed], theme: saved.theme }
    const { rerender } = render(show(preference, 'theme-2'))
    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }))
    expect(state.setTheme).toHaveBeenLastCalledWith('dark')
    state.theme = 'dark'
    rerender(show(preference, 'theme-2'))
    expect(state.setPreference).toHaveBeenCalledWith('kenvision-frame', {
      closed: ['admissions'],
      theme: 'dark',
    })
  })
})

describe('UI-2: a closed group shows what waits inside it', () => {
  it('shows the total only while closed, and marks the group that holds the page', () => {
    state.pathname = '/admin/collections/payments/12'
    render(show())
    const heading = screen.getByRole('button', { name: 'Admissions' })
    expect(heading.textContent).toBe('Admissions')
    expect(heading.dataset.current).toBe('false')
    expect(screen.getByRole('link', { current: 'page' }).textContent).toContain('Payments')
    fireEvent.click(heading)
    expect(heading.textContent).toBe('Admissions5 waiting')
    expect(heading.dataset.current).toBe('true')
  })
})

describe('Menu contents', () => {
  const frameFor = async (role: string, collections: Record<string, object>) => {
    const count = vi.fn(async (args: { overrideAccess?: boolean }) => {
      expect(args.overrideAccess).toBe(false)
      return { totalDocs: 1 }
    })
    const user = { id: 1, collection: 'users', role, fullName: 'Test Staff' }
    const payload = {
      config: { routes: { admin: '/admin' } },
      count,
      find: async () => ({ docs: [] }),
    }
    const element = (await Frame({
      payload,
      permissions: { collections, globals: {} },
      req: { user, payload },
      visibleEntities: { collections: Object.keys(collections), globals: [] },
    } as never)) as React.ReactElement<{ groups: { items: { label: string }[] }[] }>
    return {
      labels: element.props.groups.flatMap((group) => group.items.map((x) => x.label)),
      count,
    }
  }
  const full = { read: true, update: true }
  it('lists only what the person can open and change, and counts nothing else', async () => {
    const { labels, count } = await frameFor('finance', {
      applications: full,
      payments: full,
      courses: { read: true },
      media: { read: true },
      enquiries: { update: true },
      users: full,
    })
    expect(labels).toEqual(['Dashboard', 'Reports', 'Applications', 'Payments'])
    expect(count).toHaveBeenCalledTimes(2)
  })
  it('shows Staff access to a super admin', async () => {
    expect((await frameFor('super-admin', { users: full })).labels).toContain('Staff access')
  })
  it('marks the dashboard only on the dashboard, and works out initials', () => {
    expect(isCurrent('/admin/collections/media', '/admin', '/admin')).toBe(false)
    expect(isCurrent('/admin/collections/mediated', '/admin/collections/media', '/admin')).toBe(false)
    expect(initialsOf('Wanjiku Mary Kamau')).toBe('WK')
    expect(initialsOf('', 'info@example.test')).toBe('IN')
  })
})
