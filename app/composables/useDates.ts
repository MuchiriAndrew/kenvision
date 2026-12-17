const zone = 'Africa/Nairobi'
const part = (value: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, ...options }).format(new Date(value))
export const longDate = (value?: string) => value ? part(value, { day: 'numeric', month: 'long', year: 'numeric' }) : ''
export const monthYear = (value: string) => part(value, { month: 'long', year: 'numeric' })
export const dayMonth = (value: string) => ({ day: part(value, { day: 'numeric' }), month: part(value, { month: 'short' }) })
/** "14 – 18 December 2026", repeating the month or year only when it changes. */
export const dateRange = (from?: string, to?: string) => {
  if (!from) return ''
  if (!to || longDate(from) === longDate(to)) return longDate(from)
  if (monthYear(from) === monthYear(to)) return `${part(from, { day: 'numeric' })} – ${longDate(to)}`
  if (part(from, { year: 'numeric' }) === part(to, { year: 'numeric' })) return `${part(from, { day: 'numeric', month: 'long' })} – ${longDate(to)}`
  return `${longDate(from)} – ${longDate(to)}`
}
/** Daily hours; sessions stored as whole days have none. */
export const dailyHours = (from?: string, to?: string) => {
  if (!from || !to) return ''
  const time = (value: string) => part(value, { hour: '2-digit', minute: '2-digit', hour12: false })
  return time(from) === '00:00' || time(to) === '23:59' ? '' : `${time(from)} – ${time(to)}`
}
