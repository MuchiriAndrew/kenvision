import type { Where } from 'payload'
import { DAY } from './dates'
import { plural } from './text'

const HOUR = 60 * 60 * 1000
const live = { archivedAt: { exists: false } }
/** ATT-1: what waits for someone. An archived record waits for nobody. */
export const WAITING: Record<string, Where> = {
  payments: { status: { equals: 'pending' } },
  applications: { and: [{ status: { equals: 'new' } }, live] },
  enquiries: { and: [{ status: { equals: 'new' } }, live] },
}
/** ATT-2. Kenvision can change these in Website settings. */
export type Limits = { payment: number; application: number; enquiry: number }
export const limitsFrom = (settings: any): Limits => ({
  payment: Number(settings?.paymentInstructions?.confirmationWindowHours) || 24,
  application: Number(settings?.timeLimits?.applicationHours) || 24,
  enquiry: Number(settings?.timeLimits?.enquiryHours) || 48,
})
export type Task = {
  kind: keyof Limits
  id: string | number
  /** When it arrived. */
  at: string
}
export type Urgency = 'late' | 'soon' | 'later'

export const timeLeft = (task: Task, limits: Limits, now: number) =>
  limits[task.kind] * HOUR - (now - new Date(task.at).getTime())
export const urgency = (left: number): Urgency => (left <= 0 ? 'late' : left < 4 * HOUR ? 'soon' : 'later')

/** ATT-4: whole hours, rounded down. From two days on, days. */
const length = (ms: number) => {
  const hours = Math.floor(ms / HOUR)
  if (hours < 1) return 'less than 1 hour'
  return hours < 48 ? plural(hours, 'hour') : plural(Math.floor(ms / DAY), 'day')
}
/** ATT-3. */
export const urgencyLabel = (left: number) => {
  const state = urgency(left)
  if (state === 'late') return `Late by ${length(-left)}`
  return state === 'soon' ? `Due in ${length(left)}` : ''
}

/** ATT-5: late, then due soon, each by least time left. In the rest, payments come first. */
export const inOrder = <T extends Task>(tasks: T[], limits: Limits, now: number = Date.now()) => {
  const rank = { late: 0, soon: 1, later: 2 }
  return tasks
    .map((task) => {
      const left = timeLeft(task, limits, now)
      return { ...task, left, urgency: urgency(left), label: urgencyLabel(left) }
    })
    .sort((a, b) => {
      if (a.urgency !== b.urgency) return rank[a.urgency] - rank[b.urgency]
      if (a.urgency === 'later' && (a.kind === 'payment') !== (b.kind === 'payment'))
        return a.kind === 'payment' ? -1 : 1
      return a.left - b.left
    })
}
