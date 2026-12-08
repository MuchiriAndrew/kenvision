import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { AdminViewServerProps } from 'payload'
import { KenvisionDashboard } from '../../src/components/admin/KenvisionDashboard'
const dashboardFor = async (role: string, collections: string[], writable: string[]) => {
  const queries: string[] = []
  const query = (operation: string) =>
    vi.fn(async (args: { collection: string; overrideAccess?: boolean; req?: unknown }) => {
      expect(args.overrideAccess).toBe(false)
      expect(args.req).toBeDefined()
      if (!collections.includes(args.collection))
        throw new Error(`Disallowed ${operation}: ${args.collection}`)
      queries.push(args.collection)
      return operation === 'count'
        ? { totalDocs: 0 }
        : {
            docs:
              args.collection === 'intakes'
                ? [
                    {
                      id: 1,
                      name: 'Upcoming class',
                      startsAt: '2027-01-04',
                      seatLimit: 5,
                      status: 'open',
                    },
                  ]
                : [],
          }
    })
  const props = {
    initPageResult: {
      req: {
        user: { role, fullName: 'Test Staff' },
        payload: { count: query('count'), find: query('find') },
      },
      visibleEntities: { collections, globals: [] },
      permissions: {
        collections: Object.fromEntries(
          collections.map((collection) => [
            collection,
            {
              read: true,
              create: writable.includes(collection) || undefined,
              update: writable.includes(collection) || undefined,
              fields: {},
            },
          ]),
        ),
      },
    },
  } as unknown as AdminViewServerProps
  return { html: renderToStaticMarkup(await KenvisionDashboard(props)), queries }
}
describe('Role-aware CMS dashboard', () => {
  it('shows finance only authorized data and payment actions', async () => {
    const { html, queries } = await dashboardFor(
      'finance',
      ['applications', 'payments', 'students', 'intakes'],
      ['payments'],
    )
    expect(html).toContain('Payments to confirm')
    expect(html).toContain('Record cash payment')
    expect(html).not.toContain('New intake')
    expect(html).not.toContain('Issue certificate')
    expect(queries).not.toContain('enrollments')
    expect(html).toContain('Upcoming class')
  })
  it('shows editor content controls without admissions or revenue', async () => {
    const { html, queries } = await dashboardFor(
      'editor',
      ['content-pages', 'courses', 'intakes', 'enquiries'],
      ['content-pages', 'courses', 'intakes'],
    )
    expect(html).toContain('Edit homepage')
    expect(html).toContain('New intake')
    expect(html).not.toContain('Confirmed revenue')
    expect(html).not.toContain('Record cash payment')
    expect(queries).not.toContain('applications')
    expect(queries).not.toContain('payments')
  })
  it('does not query or offer administrative actions without visible collections', async () => {
    const { html, queries } = await dashboardFor('student', [], [])
    expect(queries).toEqual([])
    expect(html).not.toContain('Record cash payment')
    expect(html).not.toContain('New intake')
    expect(html).not.toContain('<h2>Needs action</h2>')
  })
})
