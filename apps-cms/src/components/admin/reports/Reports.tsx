import { Link } from '@payloadcms/ui'
import type { AdminViewServerProps } from 'payload'
import React from 'react'
import { can } from '../../../access/roles'
import { buildReport, PERIODS, reportTabs } from '../../../lib/reports'
import { one } from '../list/Table'
import { Heading, Screen } from '../ui/Screen'

export const Reports = (props: AdminViewServerProps) => (
  <Screen allowed={(user) => can(user, 'reports')} props={props}>
    {async (req) => {
      const { admin, api } = req.payload.config.routes
      const query = (props.searchParams || {}) as Record<string, string>
      const tabs = reportTabs(req.user)
      const tab = tabs.find((item) => item.id === one(query.tab)) || tabs[0]
      const period = PERIODS.find((item) => item.id === one(query.period)) || PERIODS[1]
      const report = await buildReport(req, tab.id, Number(period.id))
      const to = (change: Record<string, string>) =>
        `?${new URLSearchParams({ tab: tab.id, period: period.id, ...change }).toString()}`
      const most = Math.max(1, ...(report.chart?.columns.map((column) => column.value) || []))
      return (
        <React.Fragment>
          <Heading
            intro="How training and admissions are going. Fees in KES and USD are never added together."
            title="Reports"
          />
          <nav aria-label="Reports" className="kv-tabs">
            {tabs.map((item) => (
              <Link
                aria-current={item.id === tab.id ? 'page' : undefined}
                href={`${admin}/reports${to({ tab: item.id })}`}
                key={item.id}
                prefetch={false}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="kv-pills">
            {tab.id !== 'places' &&
              PERIODS.map((item) => (
                <Link
                  aria-current={item.id === period.id ? 'true' : undefined}
                  className="kv-pill"
                  href={`${admin}/reports${to({ period: item.id })}`}
                  key={item.id}
                  prefetch={false}
                >
                  {item.label}
                </Link>
              ))}
            <a className="kv-b2 kv-pills__end" download href={`${api}/reports/download${to({})}`}>
              Download as spreadsheet
            </a>
          </div>
          <dl className="kv-stats">
            {report.stats.map((stat) => (
              <div key={stat.label}>
                <dt>{stat.label}</dt>
                <dd>{stat.value}</dd>
                {stat.note && <dd className="kv-mute">{stat.note}</dd>}
              </div>
            ))}
          </dl>
          <div className="kv-report">
            {report.chart && (
              <section className="kv-card">
                <h2>{report.chart.title}</h2>
                <ol className="kv-columns">
                  {report.chart.columns.map((column) => (
                    <li data-chosen={column.chosen} key={column.month}>
                      <span className="kv-columns__value">{column.text}</span>
                      <span
                        aria-hidden="true"
                        className="kv-columns__bar"
                        style={{ height: `${column.value ? Math.max(1, (column.value / most) * 100) : 0}%` }}
                      />
                      <span className="kv-columns__label">{column.label}</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            {report.bars.map((bars) => {
              const top = Math.max(1, ...bars.items.map((bar) => bar.value))
              return (
                <section className="kv-card" key={bars.title}>
                  <h2>{bars.title}</h2>
                  {!bars.items.length && <p className="kv-mute">{bars.empty}</p>}
                  <ul className="kv-bars">
                    {bars.items.map((bar) => (
                      <li key={bar.label}>
                        <span>{bar.label}</span>
                        <span>
                          <strong>{bar.text}</strong>
                          {(bar.note || bar.share != null) && (
                            <span className="kv-mute"> {bar.note || `${bar.share}%`}</span>
                          )}
                        </span>
                        <span aria-hidden="true" className="kv-bar">
                          <span style={{ width: `${(bar.value / top) * 100}%` }} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )
            })}
          </div>
          <section aria-label={report.table.title} className="kv-table" role="region" tabIndex={0}>
            <h2>{report.table.title}</h2>
            <table>
              <thead>
                <tr>
                  {report.table.head.map((text) => (
                    <th key={text} scope="col">
                      {text}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.table.rows.slice(0, report.table.show).map((cells, index) => (
                  <tr key={index}>
                    {cells.map((text, column) => (
                      <td key={column}>{text}</td>
                    ))}
                  </tr>
                ))}
                {!report.table.rows.length && (
                  <tr>
                    <td colSpan={report.table.head.length}>No open classes.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>
        </React.Fragment>
      )
    }}
  </Screen>
)
