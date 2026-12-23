import { Link } from '@payloadcms/ui'
import type { AdminViewServerProps } from 'payload'
import React from 'react'
import { can, isStaff } from '../../access/roles'
import { NO_ACCESS } from '../../lib/admissions'
import { live } from '../../lib/archive'
import { withContext } from '../../lib/context'
import { dayOf, dayStart, formatDate, monthStart } from '../../lib/dates'
import { placesByIntake } from '../../lib/intakes'
import { CONFIRMED } from '../../lib/payments'
import { money } from '../../lib/text'
import { waitingFor } from '../../lib/waiting'
import { Icon, type IconName } from './frame/Icon'
import { TaskList } from './TaskList'
import { Heading } from './ui/Screen'

export const KenvisionDashboard = async ({ initPageResult }: AdminViewServerProps) => {
  const { req } = initPageResult
  const { user } = req
  const { admin } = req.payload.config.routes
  if (!isStaff(user)) return <Heading intro={NO_ACCESS} title="No access" />
  const cms = req.payload as any
  const now = Date.now()
  const mine = { overrideAccess: false, user, req }
  const list = (collection: string, query = '') => `${admin}/collections/${collection}${query}`

  const { counts, tasks, total } = await waitingFor(req, now)
  // One currency at a time: money in USD is in Reports.
  const paid = can(user, 'payments')
    ? (
        await cms.find({
          ...mine,
          collection: 'payments',
          where: { and: [{ status: { in: CONFIRMED } }, { currency: { equals: 'KES' } }] },
          select: { amount: true, paidAt: true, createdAt: true },
          pagination: false,
          depth: 0,
        })
      ).docs.filter((p: any) => new Date(p.paidAt || p.createdAt).getTime() >= monthStart(now).getTime())
    : []
  const totals = [
    'payments' in counts && { label: 'Payments to confirm', value: String(counts.payments), href: list('payments', '?show=pending') },
    'applications' in counts && { label: 'New applications', value: String(counts.applications), href: list('applications', '?show=new') },
    'enquiries' in counts && { label: 'New enquiries', value: String(counts.enquiries), href: list('enquiries', '?show=new') },
    can(user, 'payments') && {
      label: 'Confirmed this month',
      value: money('KES', paid.reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0)),
      href: list('payments', '?show=confirmed'),
    },
  ].filter(Boolean) as { label: string; value: string; href: string }[]

  const next = can(user, 'courses')
    ? (
        await cms.find({
          ...mine,
          req: withContext(req, { places: await placesByIntake(req) }),
          collection: 'intakes',
          where: {
            and: [live, { startsAt: { greater_than_equal: dayStart(dayOf(now)).toISOString() } }, { status: { not_equals: 'draft' } }],
          },
          sort: 'startsAt',
          limit: 5,
          depth: 0,
        })
      ).docs
    : []
  const home = can(user, 'website')
    ? (
        await cms.find({ ...mine, collection: 'content-pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0, select: { title: true } })
      ).docs[0]
    : null
  const actions = [
    can(user, 'payments') && { icon: 'payments', label: 'Record a payment', href: list('payments', '/create') },
    can(user, 'courses') && { icon: 'intakes', label: 'Add an intake', href: list('intakes', '/create') },
    can(user, 'certificates') && { icon: 'certificates', label: 'Issue a certificate', href: list('certificates', '/create') },
    can(user, 'announcements') && { icon: 'announcements', label: 'Write an announcement', href: list('announcements', '/create') },
    home && { icon: 'pages', label: 'Edit the homepage', href: list('content-pages', `/${home.id}`) },
  ].filter(Boolean) as { icon: IconName; label: string; href: string }[]

  return (
    <div className="kv-page">
      <Heading intro="Start with what needs your attention today." title="Dashboard" />
      {totals.length > 0 && (
        <div className="kv-stats">
          {totals.map((item) => (
            <Link href={item.href} key={item.label} prefetch={false}>
              <span>{item.label}</span>
              <strong>{item.value}</strong>
            </Link>
          ))}
        </div>
      )}
      <div className="kv-home">
        <div className="kv-home__main">
          {Object.keys(counts).length > 0 && (
            <section className="kv-list">
              <h2>Needs your attention</h2>
              <p className="kv-mute">Most urgent first. Each one stays until someone deals with it.</p>
              <TaskList
                tasks={tasks.map((task) => ({
                  key: `${task.collection}-${task.id}`,
                  icon: task.collection as IconName,
                  text: task.text,
                  detail: task.detail,
                  urgency: task.urgency,
                  label: task.label,
                  button: task.button,
                  href: list(task.collection, `/${task.id}`),
                }))}
                total={total}
              />
            </section>
          )}
          {can(user, 'courses') && (
            <section className="kv-list">
              <div className="kv-list__head">
                <h2>Next intakes</h2>
                <Link className="kv-link" href={list('intakes')} prefetch={false}>
                  See all
                </Link>
              </div>
              {next.length ? (
                <ul>
                  {next.map((intake: any) => (
                    <li className="kv-next" key={intake.id}>
                      <Link href={list('intakes', `/${intake.id}`)} prefetch={false}>
                        {intake.name}
                      </Link>
                      <span className="kv-mute">{formatDate(intake.startsAt)}</span>
                      <span className="kv-next__places">
                        {`${intake.seatsTaken} of ${intake.seatLimit ?? 0} places`}
                        <span aria-hidden="true" className="kv-bar kv-bar--thin">
                          <span
                            style={{ width: `${intake.seatLimit ? Math.min(100, (intake.seatsTaken / intake.seatLimit) * 100) : 0}%` }}
                          />
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="kv-list__empty">No classes coming up. Add an intake so people can apply.</p>
              )}
            </section>
          )}
        </div>
        {actions.length > 0 && (
          <section className="kv-card kv-quick">
            <h2>Quick actions</h2>
            {actions.map((action) => (
              <Link href={action.href} key={action.label} prefetch={false}>
                <Icon name={action.icon} size={22} />
                {action.label}
              </Link>
            ))}
          </section>
        )}
      </div>
    </div>
  )
}
