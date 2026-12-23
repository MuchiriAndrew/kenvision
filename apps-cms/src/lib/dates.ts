// Kenvision works in Nairobi time, which is three hours ahead of UTC all year.
const OFFSET = 3 * 60 * 60 * 1000
export const DAY = 24 * 60 * 60 * 1000
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const WEEKDAYS = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ')
type Dateish = Date | number | string

/** The calendar day in Nairobi, as 2027-01-04. */
export const dayOf = (value: Dateish) =>
  new Date(new Date(value).getTime() + OFFSET).toISOString().slice(0, 10)
/** The moment a Nairobi day starts, and the moment it is over. */
export const dayStart = (day: string) => new Date(`${day}T00:00:00.000+03:00`)
export const dayEnd = (day: string) => new Date(dayStart(day).getTime() + DAY)
/** How a day is stored: noon, so it stays the same day in every time zone the office may use. */
export const storeDay = (day: string) => `${day}T09:00:00.000Z`
export const addDays = (day: string, count: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + count * DAY).toISOString().slice(0, 10)
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY)
export const weekday = (day: string) => WEEKDAYS[new Date(`${day}T00:00:00Z`).getUTCDay()]

const short = (day: string) => `${Number(day.slice(8))} ${MONTHS[Number(day.slice(5, 7)) - 1]}`
/** SAVE-5: 4 Jan 2027, never 01/04/2027. */
export const formatDate = (value?: Dateish | null) =>
  value ? `${short(dayOf(value))} ${dayOf(value).slice(0, 4)}` : ''
export const formatShortDate = (value: Dateish) => short(dayOf(value))
export const formatTime = (value: Dateish) => {
  const time = new Date(new Date(value).getTime() + OFFSET)
  const hours = time.getUTCHours()
  return `${hours % 12 || 12}:${String(time.getUTCMinutes()).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`
}
export const formatWhen = (value: Dateish, now: Dateish = Date.now()) => {
  const gap = daysBetween(dayOf(value), dayOf(now))
  const day = gap === 0 ? 'Today' : gap === 1 ? 'Yesterday' : formatDate(value)
  return `${day}, ${formatTime(value)}`
}
/** The first moment of a month in Nairobi. `back` counts months before the one holding `now`. */
export const monthStart = (now: Dateish, back = 0) => {
  const [year, month] = dayOf(now).split('-').map(Number)
  const first = new Date(Date.UTC(year, month - 1 - back, 1)).toISOString().slice(0, 10)
  return dayStart(first)
}
export const monthOf = (value: Dateish) => dayOf(value).slice(0, 7)
export const monthName = (month: string, withYear = true) =>
  `${MONTHS[Number(month.slice(5)) - 1]}${withYear ? ` ${month.slice(0, 4)}` : ''}`

/** INT-7: the other two dates keep the same distance from the first day as in the original class. */
export const copyDates = (original: ClassDates, start: string) => {
  const from = original.startsAt && dayOf(original.startsAt)
  const move = (value?: string | null) =>
    from && value ? addDays(start, daysBetween(from, dayOf(value))) : ''
  return { startsAt: start, endsAt: move(original.endsAt), registrationDeadline: move(original.registrationDeadline) }
}
type ClassDates = {
  startsAt?: string | null
  endsAt?: string | null
  registrationDeadline?: string | null
}
/** Reads a day the way staff write it, 4 Jan 2027, and gives 2027-01-04. Empty when it is not a real day. */
export const parseDay = (text: string) => {
  const [, day, name, year] = /^\s*(\d{1,2})\s+([a-z]{3,9})\.?,?\s+(\d{4})\s*$/i.exec(text) || []
  if (!day) return ''
  const month = MONTHS.findIndex((m) => name.toLowerCase().startsWith(m.toLowerCase())) + 1
  if (!month) return ''
  const value = `${year}-${String(month).padStart(2, '0')}-${day.padStart(2, '0')}`
  const real = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(real.getTime()) && real.toISOString().slice(0, 10) === value ? value : ''
}
/** The other way round, for a day held as 2027-01-04. */
export const writeDay = (day: string) => (day ? `${short(day)} ${day.slice(0, 4)}` : '')
