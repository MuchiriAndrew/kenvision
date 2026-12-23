'use client'
import { useConfig } from '@payloadcms/ui'
import React, { useState } from 'react'
import { copyDates, dayOf, parseDay, writeDay } from '../../../lib/dates'
import { Dialog, Problem, send, TextInput, useAction } from '../ui/kit'

const FORMAT = 'Write the date like 25 Jan 2027'
type Dates = { startsAt?: string | null; endsAt?: string | null; registrationDeadline?: string | null }
/** INT-6 and INT-7. */
export const CopyIntake = ({
  id,
  name,
  dates,
  onClose,
}: {
  id: number | string
  name: string
  dates: Dates
  onClose: () => void
}) => {
  const { config } = useConfig()
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const [deadline, setDeadline] = useState('')
  const [code, setCode] = useState('')
  const [tried, setTried] = useState(false)
  const { busy, error, run } = useAction()
  const start = parseDay(first)
  const problems = {
    first: !start ? FORMAT : start <= dayOf(Date.now()) ? 'The first day must be in the future' : '',
    last: last && !parseDay(last) ? FORMAT : last && start && parseDay(last) < start ? 'The last day can’t be before the first day' : '',
    deadline:
      deadline && !parseDay(deadline)
        ? FORMAT
        : deadline && start && parseDay(deadline) > start
          ? 'The last day to apply can’t be after the first day'
          : '',
  }
  return (
    <Dialog onClose={onClose} title={`Copy ${name}`}>
      <p>The fee, places, course details and daily plan come across. Students and payments do not.</p>
      <TextInput
        error={tried ? problems.first : ''}
        help="For example, 25 Jan 2027. We work out the other dates from the last class."
        label="First day"
        onChange={(value) => {
          setFirst(value)
          const day = parseDay(value)
          if (!day) return
          const next = copyDates(dates, day)
          setLast(writeDay(next.endsAt))
          setDeadline(writeDay(next.registrationDeadline))
        }}
        value={first}
      />
      <div className="kv-two">
        <TextInput error={tried ? problems.last : ''} label="Last day" onChange={setLast} value={last} />
        <TextInput
          error={tried ? problems.deadline : ''}
          label="Last day to apply"
          onChange={setDeadline}
          value={deadline}
        />
      </div>
      <TextInput help="Optional" label="Class code" onChange={setCode} value={code} />
      <Problem>{error}</Problem>
      <div className="kv-buttons">
        <button
          className="kv-b1"
          disabled={busy}
          onClick={() => {
            setTried(true)
            if (problems.first || problems.last || problems.deadline) return
            void run(async () => {
              const copy = await send(`/intakes/${id}/copy`, {
                startsAt: start,
                endsAt: parseDay(last),
                registrationDeadline: parseDay(deadline),
                code,
              })
              window.location.assign(`${config.routes.admin}/collections/intakes/${copy.id}`)
            })
          }}
          type="button"
        >
          Make the copy
        </button>
        <button className="kv-b2" onClick={onClose} type="button">
          Cancel
        </button>
      </div>
    </Dialog>
  )
}
