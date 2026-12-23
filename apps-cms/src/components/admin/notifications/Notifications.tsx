import { Link } from '@payloadcms/ui'
import type { AdminViewServerProps } from 'payload'
import React from 'react'
import { isStaff } from '../../../access/roles'
import { dayOf, daysBetween, formatShortDate, formatTime } from '../../../lib/dates'
import { notificationsFor } from '../../../lib/notify'
import { Icon, type IconName } from '../frame/Icon'
import { one } from '../list/Table'
import { Heading, Screen } from '../ui/Screen'
import { Chip } from '../ui/kit'
import { MarkRead } from './MarkRead'

const ICON: Record<string, IconName> = {
  payment: 'payments',
  application: 'applications',
  enquiry: 'enquiries',
  'intake-full': 'intakes',
  announcement: 'announcements',
}
const BUTTON: Record<string, string> = { payment: 'Check payment', application: 'Review' }

export const Notifications = (props: AdminViewServerProps) => (
  <Screen allowed={isStaff} props={props}>
    {async (req) => {
      const { admin } = req.payload.config.routes
      const items = await notificationsFor(req)
      const unread = items.filter((item: any) => !item.read)
      const onlyNew = one((props.searchParams as any)?.show) === 'unread'
      const shown = onlyNew ? unread : items
      const today = dayOf(Date.now())
      const groups = [
        { title: 'Today', has: (gap: number) => gap <= 0 },
        { title: 'Yesterday', has: (gap: number) => gap === 1 },
        { title: 'Earlier', has: (gap: number) => gap > 1 },
      ].map((group) => ({
        ...group,
        items: shown.filter((item: any) => group.has(daysBetween(dayOf(item.at), today))),
      }))
      const pill = (text: string, on: boolean, query: string) => (
        <Link
          aria-current={on ? 'true' : undefined}
          className="kv-pill"
          href={`${admin}/notifications${query}`}
          prefetch={false}
        >
          {text}
        </Link>
      )
      return (
        <React.Fragment>
          <Heading intro="Payments, applications and messages that came in." title="Notifications">
            {unread.length > 0 && <MarkRead />}
          </Heading>
          <div className="kv-pills" role="group" aria-label="Show">
            {pill('All', !onlyNew, '')}
            {pill(`Unread (${unread.length})`, onlyNew, '?show=unread')}
            <Link className="kv-link kv-pills__end" href={`${admin}/account?tab=notifications`} prefetch={false}>
              Choose what you hear about
            </Link>
          </div>
          {!shown.length && (
            <section className="kv-card kv-empty">
              <p>{onlyNew ? 'You have read everything.' : 'Nothing here yet. News shows here when something comes in.'}</p>
            </section>
          )}
          {groups
            .filter((group) => group.items.length)
            .map((group) => (
              <section className="kv-list" key={group.title}>
                <h2>{group.title}</h2>
                <ul>
                  {group.items.map((item: any) => (
                    <li data-new={!item.read} key={item.id}>
                      <Icon name={ICON[item.kind] || 'bell'} size={22} />
                      <div className="kv-list__text">
                        <span className="kv-list__title">
                          {item.text}
                          {!item.read && <Chip kind="warn">New</Chip>}
                        </span>
                        <span className="kv-mute">
                          {[item.detail, group.title === 'Earlier' ? formatShortDate(item.at) : formatTime(item.at)]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </div>
                      <div className="kv-list__actions">
                        {!item.read && <MarkRead id={item.id} text={item.text} />}
                        {item.collection && item.recordId && (
                          <Link
                            className="kv-b2"
                            href={`${admin}/collections/${item.collection}/${item.recordId}`}
                            prefetch={false}
                          >
                            {BUTTON[item.kind] || 'View'}
                          </Link>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
        </React.Fragment>
      )
    }}
  </Screen>
)
