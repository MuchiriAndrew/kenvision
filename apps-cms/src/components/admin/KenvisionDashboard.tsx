import Link from 'next/link'
import type { AdminViewServerProps, Where } from 'payload'
import { StatusCell } from './StatusCell'

const number = (value: number) => new Intl.NumberFormat('en-KE').format(value)
const date = (value?: string) =>
  value ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '—'
const href = (collection: string, id?: string | number) =>
  `/admin/collections/${collection}${id ? `/${id}` : ''}`

export const KenvisionDashboard = async ({ initPageResult }: AdminViewServerProps) => {
  const { req, visibleEntities, permissions } = initPageResult
  const visible = new Set<string>(visibleEntities.collections)
  const role = (req.user as { role?: string } | null)?.role
  const canConfirm = ['super-admin', 'admin', 'registrar', 'finance'].includes(role || '')
  const month = new Date()
  month.setDate(1)
  month.setHours(0, 0, 0, 0)
  const since = month.toISOString()
  const count = async (collection: string, where?: Where) =>
    visible.has(collection)
      ? req.payload.count({
          collection: collection as 'applications',
          where,
          req,
          overrideAccess: false,
        })
      : { totalDocs: 0 }
  const find = async (collection: string, where?: Where, limit = 5, sort = '-createdAt') =>
    visible.has(collection)
      ? req.payload.find({
          collection: collection as 'applications',
          where,
          limit,
          sort,
          depth: 0,
          req,
          overrideAccess: false,
        })
      : { docs: [] }
  const [
    pending,
    newApplications,
    enquiries,
    enrollments,
    certificates,
    applications,
    intakes,
    payments,
  ] = await Promise.all([
    count('applications', { status: { equals: 'payment-submitted' } }),
    count('applications', { status: { equals: 'new' } }),
    count('enquiries', { status: { equals: 'new' } }),
    count('enrollments', {
      and: [
        { status: { in: ['confirmed', 'in-progress', 'completed'] } },
        { createdAt: { greater_than_equal: since } },
      ],
    }),
    count('certificates', { issuedAt: { greater_than_equal: since } }),
    find('applications', { status: { equals: 'payment-submitted' } }),
    find(
      'intakes',
      {
        and: [
          { startsAt: { greater_than_equal: new Date().toISOString() } },
          { status: { in: ['open', 'filling', 'full'] } },
        ],
      },
      5,
      'startsAt',
    ),
    find(
      'payments',
      {
        and: [
          { status: { equals: 'confirmed' } },
          { currency: { equals: 'KES' } },
          { paidAt: { greater_than_equal: since } },
        ],
      },
      0,
    ),
  ])
  // Payload limit:0 returns all matching records, so monthly revenue includes every confirmation.
  const revenue = payments.docs.reduce(
    (sum, payment) => sum + Number((payment as unknown as { amount?: number }).amount || 0),
    0,
  )
  const intakeRows = await Promise.all(
    intakes.docs.map(async (raw) => {
      const intake = raw as unknown as {
        id: string | number
        name: string
        startsAt: string
        seatLimit?: number
        status: string
      }
      const seats = await count('enrollments', {
        and: [
          { intake: { equals: intake.id } },
          { status: { in: ['confirmed', 'in-progress', 'completed'] } },
        ],
      })
      return { ...intake, seats: seats.totalDocs }
    }),
  )
  const user = req.user as { fullName?: string; email?: string } | null
  const firstName = user?.fullName?.split(' ')[0] || 'there'
  const metrics = [
    ...(canConfirm && visible.has('applications')
      ? [
          {
            label: 'Payments to confirm',
            value: number(pending.totalDocs),
            collection: 'applications',
            attention: pending.totalDocs > 0,
          },
        ]
      : []),
    ...(visible.has('applications')
      ? [
          {
            label: 'New applications',
            value: number(newApplications.totalDocs),
            collection: 'applications',
          },
        ]
      : []),
    ...(visible.has('enquiries')
      ? [{ label: 'New enquiries', value: number(enquiries.totalDocs), collection: 'enquiries' }]
      : []),
    ...(visible.has('enrollments')
      ? [
          {
            label: 'Enrollments this month',
            value: number(enrollments.totalDocs),
            collection: 'enrollments',
          },
        ]
      : []),
    ...(visible.has('payments')
      ? [
          {
            label: 'Confirmed revenue this month',
            value: `KES ${number(revenue)}`,
            collection: 'payments',
          },
        ]
      : []),
    ...(visible.has('certificates')
      ? [
          {
            label: 'Certificates this month',
            value: number(certificates.totalDocs),
            collection: 'certificates',
          },
        ]
      : []),
  ]
  const actions = [
    { collection: 'intakes', title: 'New intake', body: 'Add dates, venue and places' },
    {
      collection: 'announcements',
      title: 'Post announcement',
      body: 'Share an update with students',
    },
    { collection: 'payments', title: 'Record cash payment', body: 'Record an offline payment' },
    {
      collection: 'certificates',
      title: 'Issue certificate',
      body: 'Recognise a completed course',
    },
    {
      collection: 'content-pages',
      title: 'Edit homepage',
      body: 'Update public website content',
      url: '/admin/collections/content-pages?where[slug][equals]=home',
    },
  ].filter(
    (action) =>
      visible.has(action.collection) &&
      Boolean(
        action.collection === 'content-pages'
          ? permissions.collections?.[action.collection]?.update
          : permissions.collections?.[action.collection]?.create,
      ),
  )
  return (
    <main className="kv-dashboard">
      <header className="kv-dashboard__header">
        <div>
          <p className="kv-dashboard__eyebrow">
            <span /> KENVISION TECHNIKS
          </p>
          <h1>Welcome back, {firstName}</h1>
          <p className="kv-dashboard__intro">
            Admissions, training and website content in one place.
          </p>
        </div>
        <a
          className="kv-dashboard__site-link"
          href={process.env.SITE_URL || 'http://localhost:3000'}
        >
          Visit website <span aria-hidden="true">↗</span>
        </a>
      </header>
      <section className="kv-dashboard__metrics" aria-label="Needs action and this month">
        {metrics.map((metric) => (
          <Link
            key={metric.label}
            href={href(metric.collection)}
            className={`kv-dashboard__metric${metric.attention ? ' kv-dashboard__metric--attention' : ''}`}
          >
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
            <span className="kv-dashboard__metric-action">View →</span>
          </Link>
        ))}
      </section>
      <div className="kv-dashboard__content">
        <div className="kv-dashboard__stack">
          {canConfirm && visible.has('applications') && (
            <section className="kv-dashboard__section">
              <div className="kv-dashboard__section-heading">
                <div>
                  <h2>Needs action</h2>
                  <p>Submitted payments waiting for confirmation.</p>
                </div>
                <Link href={href('applications')}>View applications →</Link>
              </div>
              {applications.docs.length ? (
                applications.docs.map((raw) => {
                  const item = raw as unknown as {
                    id: number
                    applicantName: string
                    reference?: string
                    mpesaCode?: string
                  }
                  return (
                    <div className="kv-dashboard__queue" key={item.id}>
                      <div>
                        <strong>{item.applicantName}</strong>
                        <small>
                          {item.reference} · {item.mpesaCode || 'No M-Pesa code'}
                        </small>
                      </div>
                      <Link href={href('applications', item.id)}>Review & confirm →</Link>
                    </div>
                  )
                })
              ) : (
                <p className="kv-dashboard__empty">No payments waiting for confirmation.</p>
              )}
            </section>
          )}
          {visible.has('intakes') && (
            <section className="kv-dashboard__section">
              <div className="kv-dashboard__section-heading">
                <div>
                  <h2>Next intakes</h2>
                  <p>Upcoming classes and confirmed places.</p>
                </div>
                <Link href={href('intakes')}>View all →</Link>
              </div>
              {intakeRows.length ? (
                <div className="kv-dashboard__table-wrap">
                  <table className="kv-dashboard__table">
                    <thead>
                      <tr>
                        <th>Intake</th>
                        <th>Starts</th>
                        <th>Places</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {intakeRows.map((intake) => (
                        <tr key={intake.id}>
                          <td>
                            <Link href={href('intakes', intake.id)}>
                              <strong>{intake.name}</strong>
                            </Link>
                          </td>
                          <td>{date(intake.startsAt)}</td>
                          <td>
                            {visible.has('enrollments') ? intake.seats : '—'} /{' '}
                            {intake.seatLimit || '—'}
                          </td>
                          <td>
                            <StatusCell cellData={intake.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="kv-dashboard__empty">
                  No upcoming intakes. Add an intake to open registration.
                </p>
              )}
            </section>
          )}
        </div>
        <section className="kv-dashboard__section kv-dashboard__actions">
          <div className="kv-dashboard__section-heading">
            <div>
              <h2>Quick actions</h2>
              <p>Common tasks for your role.</p>
            </div>
          </div>
          {actions.map((action) => (
            <Link key={action.title} href={action.url || `${href(action.collection)}/create`}>
              <span className="kv-dashboard__plus" aria-hidden="true">
                ＋
              </span>
              <span>
                <strong>{action.title}</strong>
                <small>{action.body}</small>
              </span>
              <span className="kv-dashboard__arrow" aria-hidden="true">
                →
              </span>
            </Link>
          ))}
        </section>
      </div>
    </main>
  )
}
