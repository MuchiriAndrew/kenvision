import { describe, expect, it } from 'vitest'
import { mistakesIn } from '../../src/components/admin/form/state'
import { can, sectionsOf } from '../../src/access/roles'
import { inOrder, timeLeft, urgencyLabel, limitsFrom } from '../../src/lib/attention'
import { copyDates, dayOf, storeDay } from '../../src/lib/dates'
import { dateProblems, intakeState, openingProblems, takesApplications, trainingDays } from '../../src/lib/intakes'
import { attended, cameEveryDay } from '../../src/lib/marks'
import { menuProblem } from '../../src/lib/menu'
import { incomeReport, toCsv } from '../../src/lib/reports'

const HOUR = 3600_000
const now = Date.parse('2026-12-22T09:00:00Z')
const ago = (hours: number) => new Date(now - hours * HOUR).toISOString()
const limits = limitsFrom({})

describe('Needs your attention', () => {
  it('ATT-2: time left is the limit less the time since it arrived', () => {
    expect(limits).toEqual({ payment: 24, application: 24, enquiry: 48 })
    expect(timeLeft({ kind: 'payment', id: 1, at: ago(3) }, limits, now)).toBe(21 * HOUR)
    expect(timeLeft({ kind: 'enquiry', id: 1, at: ago(50) }, limits, now)).toBe(-2 * HOUR)
    const own = limitsFrom({
      paymentInstructions: { confirmationWindowHours: 6 },
      timeLimits: { applicationHours: 12, enquiryHours: 72 },
    })
    expect(own).toEqual({ payment: 6, application: 12, enquiry: 72 })
  })
  it('ATT-3 and ATT-4: says how late or how soon, in whole hours', () => {
    expect(urgencyLabel(-7.9 * HOUR)).toBe('Late by 7 hours')
    expect(urgencyLabel(-0.5 * HOUR)).toBe('Late by less than 1 hour')
    expect(urgencyLabel(-50 * HOUR)).toBe('Late by 2 days')
    expect(urgencyLabel(3.9 * HOUR)).toBe('Due in 3 hours')
    expect(urgencyLabel(4 * HOUR)).toBe('')
  })
  it('ATT-5: late, then due soon, then payments, then the least time left', () => {
    const order = inOrder(
      [
        { kind: 'enquiry', id: 'later-enquiry', at: ago(1) },
        { kind: 'application', id: 'later-application', at: ago(2) },
        { kind: 'payment', id: 'later-payment', at: ago(1) },
        { kind: 'application', id: 'soon', at: ago(21) },
        { kind: 'payment', id: 'late', at: ago(25) },
        { kind: 'application', id: 'later-still', at: ago(40) },
      ],
      limits,
      now,
    )
    expect(order.map((task) => task.id)).toEqual([
      'later-still',
      'late',
      'soon',
      'later-payment',
      'later-application',
      'later-enquiry',
    ])
  })
})

describe('Intakes', () => {
  const intake = {
    status: 'open',
    published: true,
    startsAt: storeDay('2027-01-04'),
    endsAt: storeDay('2027-01-08'),
    registrationDeadline: storeDay('2026-12-30'),
    seatLimit: 2,
  }
  const at = (text: string) => Date.parse(`${text}+03:00`)
  it('INT-3: closes after the last day to apply, or when it is full', () => {
    expect(intakeState(intake, 0, at('2026-12-30T23:59:00'))).toBe('open')
    expect(intakeState(intake, 0, at('2026-12-31T00:01:00'))).toBe('closed')
    expect(intakeState(intake, 2, now)).toBe('closed')
    expect(takesApplications(intake, 1, 2, now)).toBe(false)
    expect(takesApplications(intake, 1, 1, now)).toBe(true)
    expect(intakeState(intake, 0, at('2027-01-04T00:01:00'))).toBe('running')
    expect(intakeState(intake, 0, at('2027-01-09T00:01:00'))).toBe('ended')
  })
  it('INT-2: names what is missing before it can open', () => {
    expect(openingProblems({}).map((p) => p.path)).toEqual(
      expect.arrayContaining(['courses', 'startsAt', 'fee', 'seatLimit']),
    )
    expect(openingProblems({ ...intake, courses: [1], fee: 0 })).toEqual([])
  })
  it('INT-4: the dates have to be in order', () => {
    expect(dateProblems({ startsAt: storeDay('2027-01-04'), endsAt: storeDay('2027-01-03') })[0].path).toBe('endsAt')
    expect(
      dateProblems({ startsAt: storeDay('2027-01-04'), registrationDeadline: storeDay('2027-01-05') })[0].path,
    ).toBe('registrationDeadline')
    expect(dateProblems(intake)).toEqual([])
  })
  it('INT-7: the copied dates keep the same gaps', () => {
    const next = copyDates(intake, '2027-02-01')
    expect([dayOf(next.endsAt!), dayOf(next.registrationDeadline!)]).toEqual(['2027-02-05', '2027-01-27'])
  })
})

describe('Attendance', () => {
  const days = trainingDays({ startsAt: storeDay('2027-01-07'), endsAt: storeDay('2027-01-12') })
  it('CLS-1: training days are Monday to Friday', () => {
    expect(days).toEqual(['2027-01-07', '2027-01-08', '2027-01-11', '2027-01-12'])
  })
  it('CLS-2 and CLS-6: not marked is neither here nor away, and never counts as came', () => {
    const marks = {
      all: Object.fromEntries(days.map((day) => [day, 'here' as const])),
      gap: { [days[0]]: 'here' as const, [days[1]]: 'here' as const, [days[2]]: 'here' as const },
      away: { [days[0]]: 'away' as const },
    }
    expect(cameEveryDay(days, marks, 'all')).toBe(true)
    expect(cameEveryDay(days, marks, 'gap')).toBe(false)
    expect(cameEveryDay(days, marks, 'away')).toBe(false)
    expect(cameEveryDay([], {}, 'nobody')).toBe(false)
    expect(attended(days, marks, 'gap', true)).toEqual({ came: 3, of: 4 })
    expect(attended(days, { gap: marks.gap }, 'gap', false)).toEqual({ came: 3, of: 3 })
  })
})

describe('Reports', () => {
  const paid = (currency: string, amount: number, status = 'confirmed') => ({
    currency,
    amount,
    status,
    method: 'M-Pesa',
    paidAt: ago(1),
  })
  const report = incomeReport(
    [paid('KES', 40000), paid('USD', 300), paid('KES', 999, 'pending'), paid('KES', 777, 'rejected')],
    1,
    now,
  )
  it('REP-1: KES and USD are never added together', () => {
    expect(report.stats[0].value).toBe('KES 40,000')
    expect(report.stats[1].value).toBe('USD 300')
    expect(JSON.stringify(report)).not.toContain('40,300')
  })
  it('REP-2: only confirmed payments are income', () => {
    expect(report.stats[2].value).toBe('1 payment')
    expect(report.table.rows[0]).toEqual([expect.any(String), 'KES 40,000', 'USD 300'])
  })
})

describe('Who can open what', () => {
  it('a saved role opens its own sections when no ticks were saved', () => {
    expect(sectionsOf({ role: 'editor', sections: [] })).toEqual(['enquiries', 'website'])
    expect(sectionsOf({ role: 'custom', sections: [] })).toEqual([])
    expect(sectionsOf({ role: 'finance', sections: null })).toContain('payments')
  })
  it('ticks win over the role, and removed people and students open nothing', () => {
    expect(can({ role: 'custom', sections: ['reports'] }, 'payments')).toBe(false)
    expect(can({ role: 'super-admin', removedAt: '2026-01-01' }, 'payments')).toBe(false)
    expect(can({ role: 'student' }, 'applications')).toBe(false)
  })
})

describe('SAVE-2', () => {
  it('lists what to fix with each field’s own name, and leaves out what the server fills in', () => {
    const fields: any[] = [
      { name: 'reference', type: 'text', label: 'Reference', admin: { hidden: true } },
      { type: 'group', fields: [{ name: 'amount', type: 'number', label: 'Amount' }] },
    ]
    const bad = (errorMessage: string) => ({ valid: false, errorMessage }) as any
    expect(
      mistakesIn({ reference: bad('This field is required.'), amount: bad('Enter the amount') }, fields as any, {}),
    ).toEqual([{ id: 'amount', label: 'Amount', message: 'Enter the amount' }])
  })
})

describe('Website menu', () => {
  const deep = (levels: number): any =>
    levels ? [{ label: 'Item', href: '/', children: deep(levels - 1) }] : []
  it('takes three levels, with an empty list under the last one', () => {
    expect(menuProblem({ nav: deep(3) })).toBeUndefined()
    expect(menuProblem({ nav: deep(4) })).toBe('The menu can only be three levels deep')
  })
})

describe('REP-6', () => {
  it('writes money as numbers and never runs what a visitor typed', () => {
    const csv = toCsv({ head: ['Month', 'KES', 'USD'], rows: [['=1+1', 'KES 40,000', 'USD 0']] } as any)
    expect(csv).toBe("\ufeffMonth,KES,USD\r\n'=1+1,40000,0")
  })
})
