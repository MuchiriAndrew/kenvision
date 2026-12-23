import { APIError, type PayloadRequest } from 'payload'
import { can, idOf, isRole, isSuper } from '../access/roles'
import { NO_ACCESS } from './admissions'
import { dayOf, formatDate, monthName, monthOf, monthStart } from './dates'
import { HOLDS_PLACE, intakeState, placesByIntake } from './intakes'
import { CONFIRMED } from './payments'
import { label, money, plural } from './text'

export const TABS = [
  { id: 'income', label: 'Income' },
  { id: 'places', label: 'Class places' },
  { id: 'applications', label: 'Applications' },
  { id: 'students', label: 'Students' },
  { id: 'enquiries', label: 'Enquiries' },
] as const
export type TabId = (typeof TABS)[number]['id']
export const PERIODS = [
  { id: '1', label: 'This month', words: 'this month' },
  { id: '3', label: 'Last 3 months', words: 'in the last 3 months' },
  { id: '6', label: 'Last 6 months', words: 'in the last 6 months' },
] as const

export type Stat = { label: string; value: string; note?: string }
export type Bar = { label: string; value: number; text: string; share?: number; note?: string }
export type Column = { month: string; label: string; value: number; text: string; chosen: boolean }
export type Table = { title: string; head: string[]; rows: string[][]; /** How many rows the page shows. The spreadsheet has them all. */ show?: number }
export type Report = {
  stats: Stat[]
  chart?: { title: string; columns: Column[] }
  bars: { title: string; items: Bar[]; empty: string }[]
  table: Table
}

/** STAFF-3 for reports. Income is for super admins and Finance (05-open-questions.md). */
export const reportTabs = (user: any) =>
  can(user, 'reports')
    ? TABS.filter((tab) => tab.id !== 'income' || isSuper(user) || isRole(user, 'finance') || can(user, 'payments'))
    : []

/** The six months the chart shows, oldest first. */
const months = (now: number) =>
  [5, 4, 3, 2, 1, 0].map((back) => monthOf(monthStart(now, back)))
const short = (value: number) =>
  value >= 1_000_000
    ? `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}m`
    : value >= 1000
      ? `${Math.round(value / 1000)}k`
      : String(Math.round(value))
const sum = (list: any[], value: (item: any) => number) => list.reduce((total, item) => total + value(item), 0)
const chart = (
  title: string,
  now: number,
  period: number,
  items: any[],
  when: (item: any) => string,
  value: (item: any) => number = () => 1,
  text: (value: number) => string = String,
) => {
  const all = months(now)
  return {
    title,
    columns: all.map((month, index) => {
      const total = sum(items.filter((item) => monthOf(when(item)) === month), value)
      return {
        month,
        label: monthName(month, false),
        value: total,
        text: text(total),
        chosen: index >= all.length - period,
      }
    }),
  }
}
const grouped = (
  items: any[],
  key: (item: any) => string,
  value: (item: any) => number = () => 1,
  text: (value: number) => string = String,
  shares = false,
): Bar[] => {
  const totals = new Map<string, number>()
  for (const item of items) totals.set(key(item), (totals.get(key(item)) || 0) + value(item))
  const whole = sum(items, value)
  return [...totals]
    .map(([name, total]) => ({
      label: name,
      value: total,
      text: text(total),
      ...(shares && whole ? { share: Math.round((total / whole) * 100) } : {}),
    }))
    .sort((a, b) => b.value - a.value)
}
const wordsFor = (period: number) => PERIODS.find((p) => Number(p.id) === period)!.words
const within = (items: any[], when: (item: any) => string, now: number, period: number) => {
  const from = monthStart(now, period - 1).getTime()
  return items.filter((item) => {
    const at = new Date(when(item)).getTime()
    return at >= from && at < monthStart(now, -1).getTime()
  })
}
const paidOn = (payment: any) => payment.paidAt || payment.createdAt

/** REP-1 and REP-2: each currency is counted by itself, and only confirmed payments count. */
export const incomeReport = (payments: any[], period: number, now: number): Report => {
  const currency = (code: string) => (payment: any) => (payment.currency || 'KES') === code
  const amount = (payment: any) => Number(payment.amount || 0)
  const confirmed = payments.filter((p) => CONFIRMED.includes(p.status))
  const waiting = payments.filter((p) => p.status === 'pending')
  const chosen = within(confirmed, paidOn, now, period)
  const kes = chosen.filter(currency('KES'))
  const usd = chosen.filter(currency('USD'))
  const list = months(now).slice(-period).reverse()
  const usdBars = grouped(usd, (p) => p.method || 'Not written down', amount, (v) => money('USD', v), true)
  return {
    stats: [
      { label: 'Confirmed in KES', value: money('KES', sum(kes, amount)), note: wordsFor(period) },
      { label: 'Confirmed in USD', value: money('USD', sum(usd, amount)), note: wordsFor(period) },
      {
        label: 'Waiting to confirm',
        value: plural(waiting.length, 'payment'),
        note: `${money('KES', sum(waiting.filter(currency('KES')), amount))} and ${money('USD', sum(waiting.filter(currency('USD')), amount))}`,
      },
    ],
    chart: chart(
      'Confirmed income in KES, by month',
      now,
      period,
      confirmed.filter(currency('KES')),
      paidOn,
      amount,
      short,
    ),
    bars: [
      {
        title: 'How people paid, in KES',
        items: grouped(kes, (p) => p.method || 'Not written down', amount, (v) => money('KES', v), true),
        empty: `No confirmed payments in KES ${wordsFor(period)}.`,
      },
      ...(usdBars.length ? [{ title: 'How people paid, in USD', items: usdBars, empty: '' }] : []),
    ],
    table: {
      title: 'Month by month',
      head: ['Month', 'KES', 'USD'],
      rows: list.map((month) => {
        const of = (code: string) =>
          money(code, sum(confirmed.filter((p) => currency(code)(p) && monthOf(paidOn(p)) === month), amount))
        return [monthName(month), of('KES'), of('USD')]
      }),
    },
  }
}

/** REP-4: open classes only. This is how things stand today, so it has no period. */
export const placesReport = (intakes: any[], taken: Map<string, number>, now: number): Report => {
  const open = intakes
    .map((intake) => ({ ...intake, taken: taken.get(String(intake.id)) || 0 }))
    .filter((intake) => !intake.archivedAt && intakeState(intake, intake.taken, now) === 'open')
  const left = (intake: any) => Math.max(0, Number(intake.seatLimit || 0) - intake.taken)
  const deadline = (intake: any) => intake.registrationDeadline || intake.startsAt
  const closing = [...open].sort((a, b) => dayOf(deadline(a)).localeCompare(dayOf(deadline(b))))
  const next = closing[0]
  const nobody = open.filter((intake) => !intake.taken).length
  const starts = [...new Set(open.map((i) => monthOf(i.startsAt)))].sort().slice(0, 6)
  const years = [...new Set(starts.map((month) => month.slice(0, 4)))]
  const same = closing.filter((i) => dayOf(deadline(i)) === dayOf(deadline(next))).length
  return {
    stats: [
      {
        label: 'Places taken',
        value: `${sum(open, (i) => i.taken)} of ${sum(open, (i) => Number(i.seatLimit || 0))}`,
        note: plural(open.length, 'open class', 'open classes'),
      },
      {
        label: 'Closing next',
        value: next ? plural(same, 'class', 'classes') : 'Nothing',
        note: next ? `Last day to apply is ${formatDate(deadline(next))}` : '',
      },
      { label: 'Classes with nobody yet', value: String(nobody), note: nobody ? 'Promote the ones closing first' : '' },
    ],
    ...(starts.length
      ? {
          chart: {
            title: `Places on sale, by start month${years.length === 1 ? ` in ${years[0]}` : ''}`,
            columns: starts.map((month) => {
              const value = sum(open.filter((i) => monthOf(i.startsAt) === month), left)
              return { month, label: monthName(month, false), value, text: String(value), chosen: true }
            }),
          },
        }
      : {}),
    bars: [
      {
        title: 'Places on sale, by category',
        items: grouped(open, (i) => i.category || 'No category', left, String, true),
        empty: 'No open classes.',
      },
    ],
    table: {
      title: 'Closing next',
      head: ['Class', 'Starts', 'Last day to apply', 'Places left'],
      show: Math.max(same, 10),
      rows: closing.map((i) => [i.name, formatDate(i.startsAt), formatDate(deadline(i)), `${left(i)} of ${i.seatLimit ?? 0}`]),
    },
  }
}

const PAID = ['confirmed', 'payment-submitted']
/** REP-5. */
export const applicationsReport = (applications: any[], period: number, now: number): Report => {
  const chosen = within(applications, (a) => a.createdAt, now, period)
  const placed = chosen.filter((a) => a.status === 'confirmed')
  const sentPayment = chosen.filter((a) => PAID.includes(a.status) || a.paymentStatus === 'paid')
  const unpaid = chosen.filter((a) => ['new', 'reviewing', 'awaiting-payment'].includes(a.status) && a.paymentStatus !== 'paid')
  const share = (list: any[]) => (chosen.length ? Math.round((list.length / chosen.length) * 100) : 0)
  return {
    stats: [
      { label: 'Applied', value: String(chosen.length), note: wordsFor(period) },
      {
        label: 'Got a place',
        value: String(placed.length),
        note: chosen.length ? `${share(placed)}% of applicants` : '',
      },
      { label: 'Not paid yet', value: String(unpaid.length), note: unpaid.length ? 'Worth a follow-up call' : '' },
    ],
    chart: chart('Applications, by month', now, period, applications, (a) => a.createdAt),
    bars: [
      {
        title: 'How far applicants got',
        items: chosen.length
          ? [
              { label: 'Applied', value: chosen.length, text: String(chosen.length) },
              { label: 'Sent payment', value: sentPayment.length, text: String(sentPayment.length), note: `${share(sentPayment)}% of applicants` },
              { label: 'Got a place', value: placed.length, text: String(placed.length), note: `${share(placed)}% of applicants` },
            ]
          : [],
        empty: `Nobody applied ${wordsFor(period)}.`,
      },
      {
        title: 'How they heard about Kenvision',
        items: grouped(chosen, (a) => a.referralSource || 'Did not say', undefined, String, true),
        empty: `Nobody applied ${wordsFor(period)}.`,
      },
    ],
    table: {
      title: 'Month by month',
      head: ['Month', 'Applied', 'Sent payment', 'Got a place'],
      rows: months(now).slice(-period).reverse().map((month) => {
        const of = (list: any[]) => String(list.filter((a) => monthOf(a.createdAt) === month).length)
        return [monthName(month), of(chosen), of(sentPayment), of(placed)]
      }),
    },
  }
}

/** People who finished a class, whether or not staff changed their enrolment by hand. */
export const studentsReport = (
  enrolments: any[],
  certificates: any[],
  period: number,
  now: number,
): Report => {
  const finished = enrolments.filter(
    (e) => HOLDS_PLACE.includes(e.status) && e.intake?.startsAt && intakeState(e.intake, 0, now) === 'ended',
  )
  const endedOn = (e: any) => e.intake.endsAt || e.intake.startsAt
  const chosen = within(finished, endedOn, now, period)
  const valid = certificates.filter((c) => c.status === 'valid')
  const issued = within(valid, (c) => c.issuedAt, now, period)
  const has = new Set<string>()
  for (const c of valid) {
    if (c.intake) has.add(`${idOf(c.student)}:i${idOf(c.intake)}`)
    else has.add(`${idOf(c.student)}:c${idOf(c.course)}`)
  }
  const covered = (e: any) =>
    has.has(`${idOf(e.student)}:i${idOf(e.intake)}`) ||
    (e.intake.courses || []).some((c: any) => has.has(`${idOf(e.student)}:c${idOf(c)}`))
  const owed = chosen.filter((e) => !covered(e))
  // The three most common countries, and the rest together.
  const countries = grouped(chosen, (e) => e.student?.country || 'Not written down')
  const common = new Set(countries.slice(0, countries.length > 4 ? 3 : 4).map((bar) => bar.label))
  return {
    stats: [
      { label: 'Finished a class', value: String(chosen.length), note: wordsFor(period) },
      { label: 'Certificates issued', value: String(issued.length), note: wordsFor(period) },
      { label: 'Still owed a certificate', value: String(owed.length), note: owed.length ? 'Issue these first' : '' },
    ],
    chart: chart('Students who finished, by month', now, period, finished, endedOn),
    bars: [
      {
        title: 'Where students came from',
        items: grouped(
          chosen,
          (e) => {
            const country = e.student?.country || 'Not written down'
            return common.has(country) ? country : 'Other countries'
          },
          undefined,
          String,
          true,
        ),
        empty: `Nobody finished a class ${wordsFor(period)}.`,
      },
    ],
    table: {
      title: 'Month by month',
      head: ['Month', 'Finished', 'Certificates issued'],
      rows: months(now).slice(-period).reverse().map((month) => [
        monthName(month),
        String(finished.filter((e) => monthOf(endedOn(e)) === month).length),
        String(valid.filter((c) => c.issuedAt && monthOf(c.issuedAt) === month).length),
      ]),
    },
  }
}
export const enquiriesReport = (enquiries: any[], period: number, now: number): Report => {
  const chosen = within(enquiries, (e) => e.createdAt, now, period)
  const open = chosen.filter((e) => e.status === 'new')
  const team = chosen.filter((e) => e.type === 'corporate-training').length
  const list = months(now).slice(-period).reverse()
  const count = (month: string, test: (e: any) => boolean = () => true) =>
    String(enquiries.filter((e) => monthOf(e.createdAt) === month && test(e)).length)
  return {
    stats: [
      { label: 'Enquiries', value: String(chosen.length), note: wordsFor(period) },
      { label: 'Not answered yet', value: String(open.length), note: open.length ? 'Open them from the dashboard' : '' },
      {
        label: 'Asked about team training',
        value: String(team),
        note: chosen.length ? `${Math.round((team / chosen.length) * 100)}% of enquiries` : '',
      },
    ],
    chart: chart('Enquiries, by month', now, period, enquiries, (e) => e.createdAt),
    bars: [
      {
        title: 'What people asked about',
        items: grouped(chosen, (e) => label('enquiryType', e.type || 'general'), undefined, String, true),
        empty: `No enquiries ${wordsFor(period)}.`,
      },
    ],
    table: {
      title: 'Month by month',
      head: ['Month', 'General', 'Team training', 'Site survey'],
      rows: list.map((month) => [
        monthName(month),
        count(month, (e) => (e.type || 'general') === 'general'),
        count(month, (e) => e.type === 'corporate-training'),
        count(month, (e) => e.type === 'site-survey'),
      ]),
    },
  }
}

export async function buildReport(req: PayloadRequest, tab: string, period: number, now = Date.now()) {
  if (!reportTabs(req.user).some((item) => item.id === tab)) throw new APIError(NO_ACCESS, 403)
  // The section "Reports" decides who may see these totals, so the records themselves are read by the server.
  const all = async (collection: string, where: any = {}, depth = 0, select?: any) =>
    (
      await (req.payload as any).find({
        collection,
        where,
        pagination: false,
        depth,
        select,
        overrideAccess: true,
        req,
      })
    ).docs
  const since = { createdAt: { greater_than_equal: monthStart(now, 5).toISOString() } }
  switch (tab as TabId) {
    case 'income':
      return incomeReport(await all('payments'), period, now)
    case 'places':
      return placesReport(await all('intakes'), await placesByIntake(req), now)
    case 'applications':
      return applicationsReport(await all('applications', since, 1), period, now)
    case 'students':
      return studentsReport(await all('enrollments', {}, 1), await all('certificates'), period, now)
    default:
      return enquiriesReport(await all('enquiries', since), period, now)
  }
}
/** REP-6. A cell that starts like a formula is quoted, so a spreadsheet never runs what a visitor typed. */
export const toCsv = (table: Table) =>
  '\ufeff' +
  [table.head, ...table.rows]
    .map((row) =>
      row
        .map((value, column) => {
          // Money under a KES or USD heading is a plain number, so the spreadsheet can add it up.
          const head = table.head[column]
          const cell =
            ['KES', 'USD'].includes(head) && value.startsWith(`${head} `)
              ? value.slice(4).replaceAll(',', '')
              : value
          const text = /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell
          return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
        })
        .join(','),
    )
    .join('\r\n')
export const downloadReport = async (req: PayloadRequest) => {
  try {
    const tab = String(req.query.tab || 'income')
    const period = [1, 3, 6].includes(Number(req.query.period)) ? Number(req.query.period) : 3
    const report = await buildReport(req, tab, period)
    return new Response(toCsv(report.table), {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="kenvision-${tab}-${dayOf(Date.now())}.csv"`,
        'cache-control': 'private, no-store',
      },
    })
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: error.status || 400 })
  }
}
