/** The lists shown beside a main action. The server checks the same things again. */
export type Check = { label: string; done: boolean }
const filled = (value: unknown) =>
  value != null && value !== '' && !(Array.isArray(value) && !value.length)

/** PAY-1. */
export const confirmChecks = (payment: any): Check[] => [
  { label: 'Student chosen', done: Boolean(payment.student || payment.application) },
  { label: 'Intake chosen', done: Boolean(payment.intake) },
  { label: 'Amount entered', done: Number(payment.amount) > 0 },
  {
    label: payment.method === 'Cash' ? 'No code needed for cash' : 'Code or reference entered',
    done: payment.method === 'Cash' || Boolean(String(payment.mpesaCode || '').trim()),
  },
]
/** APP-1. */
export const placeChecks = (application: any): Check[] => [
  { label: 'Intake chosen', done: Boolean(application.intake) },
  { label: 'Policies agreed', done: Boolean(application.agreedToPolicies) },
  { label: 'Payment received', done: application.paymentStatus === 'paid' },
]
/** INT-2. */
export const openChecks = (intake: any): Check[] => [
  { label: 'Course chosen', done: filled(intake.courses) },
  { label: 'Start date set', done: filled(intake.startsAt) },
  { label: 'Fee set', done: filled(intake.fee) },
  { label: 'Number of places set', done: filled(intake.seatLimit) },
]
export const issueChecks = (certificate: any): Check[] => [
  { label: 'Student chosen', done: Boolean(certificate.student) },
  { label: 'Course chosen', done: Boolean(certificate.course) },
]
