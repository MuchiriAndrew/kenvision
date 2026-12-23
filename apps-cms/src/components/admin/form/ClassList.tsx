'use client'
import { useDocumentInfo, useField } from '@payloadcms/ui'
import React, { useCallback, useEffect, useState } from 'react'
import { formatShortDate, weekday, writeDay } from '../../../lib/dates'
import { attended, cameEveryDay, type Mark, type Marks } from '../../../lib/marks'
import { plural } from '../../../lib/text'
import { Icon } from '../frame/Icon'
import { Ask, Chip, Problem, reloadWith, send } from '../ui/kit'

type List = {
  state: string
  today: string
  days: string[]
  marks: Marks
  canIssue: boolean
  hasCourse: boolean
  students: { id: string; name: string; issued: boolean }[]
}
const dayLabel = (day: string) => formatShortDate(`${day}T12:00:00Z`)
/** CLS-1: one week at a time. */
const weeksOf = (days: string[]) => {
  const weeks: string[][] = []
  for (const day of days) {
    const last = weeks[weeks.length - 1]
    if (!last || weekday(day) === 'Monday' || Date.parse(day) - Date.parse(last[0]) >= 7 * 86400000)
      weeks.push([day])
    else last.push(day)
  }
  return weeks
}
const merge = (marks: Marks, changes: Marks): Marks => {
  const next: Marks = structuredClone(marks)
  for (const [student, days] of Object.entries(changes)) next[student] = { ...next[student], ...days }
  return next
}

export const ClassList = () => {
  const { id, savedDocumentData } = useDocumentInfo()
  const { setValue, value } = useField<Marks>({ path: 'attendanceMarks' })
  const changes = value || {}
  const [list, setList] = useState<List | null>(null)
  const [error, setError] = useState('')
  const [chosen, setChosen] = useState('')
  const [ticked, setTicked] = useState<Set<string> | null>(null)
  const [asking, setAsking] = useState(false)
  const saved = savedDocumentData?.updatedAt

  const load = useCallback(async () => {
    try {
      const next: List = await send(`/intakes/${id}/class-list`, undefined, 'GET')
      setList(next)
      setError('')
      // CLS-3: today, or the last day once the class is over.
      setChosen((day) => {
        if (next.days.includes(day)) return day
        const past = next.days.filter((d) => d <= next.today)
        return past[past.length - 1] || next.days[0] || ''
      })
    } catch (problem: any) {
      setError(problem.message)
    }
  }, [id])
  useEffect(() => {
    // Saved marks come back from the server, so nothing is left waiting here.
    setValue(undefined, true)
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, saved])

  if (error)
    return (
      <section className="kv-card">
        <Problem>{error}</Problem>
        <button className="kv-b2" onClick={() => void load()} type="button">
          Try again
        </button>
      </section>
    )
  if (!list) return <div aria-busy="true" aria-label="Loading the class list" className="kv-loading" />

  const { days, students, today } = list
  if (!students.length)
    return (
      <section className="kv-card kv-empty">
        <h3>Nobody has a place yet</h3>
        <p>Students appear here once you confirm their place.</p>
      </section>
    )
  const marks = merge(list.marks, changes)
  const ended = list.state === 'ended'
  const started = days[0] <= today
  const weeks = weeksOf(days)
  const week = Math.max(0, weeks.findIndex((w) => w.includes(chosen)))
  const future = chosen > today
  const set = (entries: [string, Mark | null][]) => {
    const next: Marks = structuredClone(changes)
    for (const [student, mark] of entries) (next[student] ??= {})[chosen] = mark
    setValue(next)
  }
  const came = (student: string) => {
    const { came: here, of } = attended(days, marks, student, ended)
    return of ? `Came ${here} of ${plural(of, 'day')}` : 'No days marked yet'
  }
  // CLS-6.
  const issuing = students.filter((s) => !s.issued)
  const picks =
    ticked || new Set(issuing.filter((s) => cameEveryDay(days, marks, s.id)).map((s) => s.id))
  const count = issuing.filter((s) => picks.has(s.id)).length
  const unsaved = Object.keys(changes).length > 0
  const last = days[days.length - 1]
  const issue = async () => {
    const result = await send(`/intakes/${id}/issue-certificates`, {
      students: issuing.filter((s) => picks.has(s.id)).map((s) => s.id),
    })
    if (result.failed)
      reloadWith(
        `Issued ${plural(result.issued, 'certificate')}. ${plural(result.failed, 'email')} could not be sent. Open the certificate to send it again.`,
        'warning',
      )
    else reloadWith(`Issued and emailed ${plural(result.issued, 'certificate')}.`)
  }

  return (
    <React.Fragment>
      <section className="kv-card">
        <h3>Attendance</h3>
        <p className="kv-mute">
          {writeDay(days[0])} to {writeDay(last)} ·{' '}
          {ended
            ? 'Finished'
            : started
              ? `Day ${days.filter((d) => d <= today).length} of ${days.length}`
              : 'Not started yet'}
        </p>
        <div aria-label="Training days" className="kv-days" role="group">
          {weeks.length > 1 && (
            <button
              aria-label="Earlier week"
              className="kv-b2 kv-square"
              disabled={!week}
              onClick={() => setChosen(weeks[week - 1][weeks[week - 1].length - 1])}
              type="button"
            >
              <Icon name="left" size={18} />
            </button>
          )}
          {weeks[week].map((day) => (
            <button
              aria-pressed={day === chosen}
              className="kv-day"
              disabled={day > today}
              key={day}
              onClick={() => setChosen(day)}
              type="button"
            >
              <span>{weekday(day).slice(0, 3)}</span>
              {dayLabel(day)}
            </button>
          ))}
          {weeks.length > 1 && (
            <button
              aria-label="Later week"
              className="kv-b2 kv-square"
              disabled={week >= weeks.length - 1 || weeks[week + 1][0] > today}
              onClick={() => setChosen(weeks[week + 1][0])}
              type="button"
            >
              <Icon name="right" size={18} />
            </button>
          )}
        </div>
        {future ? (
          <p>You can mark attendance from the first day of the class.</p>
        ) : (
          <React.Fragment>
            <div className="kv-row kv-row--head">
              <strong>
                {chosen === today ? 'Today, ' : ''}
                {weekday(chosen)} {dayLabel(chosen)}
              </strong>
              <button
                className="kv-b2"
                onClick={() => set(students.map((s) => [s.id, 'here']))}
                type="button"
              >
                Mark everyone here
              </button>
            </div>
            <ul className="kv-rows">
              {students.map((student) => {
                const mark = marks[student.id]?.[chosen] || null
                return (
                  <li key={student.id}>
                    <div>
                      <strong>{student.name}</strong>
                      <p className="kv-mute">{came(student.id)}</p>
                    </div>
                    <div aria-label={student.name} className="kv-marks" role="group">
                      {(['here', 'away'] as const).map((option) => (
                        <button
                          aria-pressed={mark === option}
                          className={`kv-choice kv-choice--${option}`}
                          key={option}
                          onClick={() => set([[student.id, mark === option ? null : option]])}
                          type="button"
                        >
                          {option === 'here' ? 'Here' : 'Away'}
                        </button>
                      ))}
                    </div>
                  </li>
                )
              })}
            </ul>
          </React.Fragment>
        )}
      </section>
      <section className="kv-card">
        <h3>Certificates</h3>
        {!ended ? (
          <p className="kv-mute">You can issue certificates once the class ends on {writeDay(last)}.</p>
        ) : !list.canIssue ? (
          <p className="kv-mute">Someone who can open Certificates issues them from here.</p>
        ) : (
          <React.Fragment>
            <p className="kv-mute">
              People who came every day are ticked for you. Check the others before you tick them.
            </p>
            <ul className="kv-rows">
              {students.map((student) => (
                <li key={student.id}>
                  <label className="kv-tick">
                    <input
                      checked={student.issued || picks.has(student.id)}
                      disabled={student.issued}
                      onChange={(event) => {
                        const next = new Set(picks)
                        if (event.target.checked) next.add(student.id)
                        else next.delete(student.id)
                        setTicked(next)
                      }}
                      type="checkbox"
                    />
                    <span>
                      <strong>{student.name}</strong>
                      <span className="kv-mute">{came(student.id)}</span>
                    </span>
                  </label>
                  {student.issued && <Chip>Issued</Chip>}
                </li>
              ))}
            </ul>
            {issuing.length > 0 && (
              <button
                className="kv-b1"
                disabled={!count || unsaved || !list.hasCourse}
                onClick={() => setAsking(true)}
                type="button"
              >
                Issue {plural(count, 'certificate')}
              </button>
            )}
            {unsaved && <p className="kv-field__help">Save the attendance first.</p>}
          </React.Fragment>
        )}
      </section>
      {asking && (
        <Ask
          onClose={() => setAsking(false)}
          onYes={issue}
          title={`Issue ${plural(count, 'certificate')}?`}
          yes="Issue and email"
        >
          <p>
            Each person gets an email with their certificate. Certificates can’t be deleted afterwards, only
            cancelled.
          </p>
        </Ask>
      )}
    </React.Fragment>
  )
}
