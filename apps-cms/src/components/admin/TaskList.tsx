'use client'
import { Link } from '@payloadcms/ui'
import React, { useState } from 'react'
import { Icon, type IconName } from './frame/Icon'
import { Chip } from './ui/kit'

type Task = {
  key: string
  icon: IconName
  text: string
  detail: string
  urgency: 'late' | 'soon' | 'later'
  label: string
  button: string
  href: string
}
/** ATT-6: five, and up to twenty after "See all". */
export const TaskList = ({ tasks, total }: { tasks: Task[]; total: number }) => {
  const [all, setAll] = useState(false)
  if (!tasks.length)
    return (
      <p className="kv-list__empty">
        Nothing is waiting. New payments, applications and enquiries will show here.
      </p>
    )
  return (
    <React.Fragment>
      <ul>
        {(all ? tasks : tasks.slice(0, 5)).map((task) => (
          <li data-urgency={task.urgency} key={task.key}>
            <Icon name={task.icon} size={22} />
            <div className="kv-list__text">
              <span className="kv-list__title">
                {task.text}
                {task.label && <Chip kind={task.urgency === 'late' ? 'late' : 'warn'}>{task.label}</Chip>}
              </span>
              <span className="kv-mute">{task.detail}</span>
            </div>
            <Link aria-label={`${task.button}: ${task.text}`} className="kv-b2" href={task.href} prefetch={false}>
              {task.button}
            </Link>
          </li>
        ))}
      </ul>
      {total > 5 && (
        <div className="kv-list__more">
          <button className="kv-link" onClick={() => setAll(!all)} type="button">
            {all ? 'See fewer' : `See all ${total}`}
          </button>
          {all && total > tasks.length && (
            <span className="kv-mute">Showing the {tasks.length} most urgent. The rest are in their own lists.</span>
          )}
        </div>
      )}
    </React.Fragment>
  )
}
