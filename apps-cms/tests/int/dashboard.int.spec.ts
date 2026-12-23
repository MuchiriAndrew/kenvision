import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { AdminViewServerProps } from 'payload'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@payloadcms/ui', () => ({
  Link: ({ prefetch: _, ...props }: Record<string, unknown>) => React.createElement('a', props),
}))
vi.mock('@payloadcms/next/templates', () => ({}))
import { KenvisionDashboard } from '../../src/components/admin/KenvisionDashboard'

const dashboardFor = async (user: Record<string, unknown>) => {
  const asked: string[] = []
  const find = vi.fn(async (args: any) => {
    // Counting places is the one question asked for everybody. The rest must respect who is asking.
    if (args.collection !== 'enrollments') {
      expect(args.overrideAccess).toBe(false)
      asked.push(args.collection)
    }
    const docs: Record<string, any[]> = {
      intakes: [{ id: 1, name: 'Upcoming class', startsAt: '2027-01-04', seatLimit: 5, seatsTaken: 2 }],
      'content-pages': [{ id: 9 }],
      payments: args.where?.and
        ? [{ amount: 40000, paidAt: new Date().toISOString() }]
        : [{ id: 3, payerName: 'Faith W.', amount: 18000, currency: 'KES', method: 'M-Pesa', createdAt: new Date().toISOString() }],
    }
    const found = docs[args.collection] || []
    return { docs: found, totalDocs: found.length }
  })
  const props = {
    initPageResult: {
      req: {
        user,
        context: {},
        payload: { find, findGlobal: async () => ({}), config: { routes: { admin: '/admin' } } },
      },
    },
  } as unknown as AdminViewServerProps
  return { html: renderToStaticMarkup(await KenvisionDashboard(props)), asked: [...new Set(asked)].sort() }
}

describe('STAFF-3: the dashboard shows only what a person can open', () => {
  it('Finance sees payments and applications', async () => {
    const { html, asked } = await dashboardFor({ role: 'finance' })
    expect(html).toContain('Payments to confirm')
    expect(html).toContain('KES 40,000')
    expect(html).toContain('Faith W. paid KES 18,000 by M-Pesa')
    expect(html).toContain('Record a payment')
    expect(html).not.toContain('Add an intake')
    expect(html).not.toContain('Next intakes')
    expect(asked).toEqual(['applications', 'payments'])
  })
  it('an editor sees enquiries and the homepage', async () => {
    const { html, asked } = await dashboardFor({ role: 'editor' })
    expect(html).toContain('Edit the homepage')
    expect(html).not.toContain('Confirmed this month')
    expect(asked).toEqual(['content-pages', 'enquiries'])
  })
  it('a registrar sees the next classes and their places', async () => {
    const { html } = await dashboardFor({ role: 'registrar' })
    expect(html).toContain('2 of 5 places')
    expect(html).not.toContain('Payments to confirm')
  })
  it('a student sees nothing', async () => {
    const { html, asked } = await dashboardFor({ role: 'student' })
    expect(html).toContain('No access')
    expect(asked).toEqual([])
  })
})
