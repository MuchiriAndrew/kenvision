/** Words shown for stored values. The stored values stay as they are: field-map.md, section 6. */
export const LABELS: Record<string, Record<string, string>> = {
  application: {
    new: 'New',
    reviewing: 'Reviewing',
    'awaiting-payment': 'Waiting for payment',
    'payment-submitted': 'Payment sent',
    confirmed: 'Confirmed',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
  },
  applicationPayment: {
    pending: 'Not paid yet',
    paid: 'Paid',
    failed: 'Failed',
    refunded: 'Refunded',
  },
  payment: {
    pending: 'To confirm',
    confirmed: 'Confirmed',
    paid: 'Confirmed',
    rejected: 'Rejected',
    failed: 'Rejected',
    refunded: 'Refunded',
  },
  enquiry: { new: 'New', 'in-progress': 'In progress', closed: 'Closed' },
  enquiryType: {
    general: 'General',
    'corporate-training': 'Team training',
    'site-survey': 'Site survey',
  },
  intake: { draft: 'Draft', open: 'Open', running: 'Running', ended: 'Ended', closed: 'Closed' },
  enrolment: {
    'pending-payment': 'Waiting for payment',
    confirmed: 'Confirmed',
    'in-progress': 'In progress',
    completed: 'Completed',
    cancelled: 'Cancelled',
  },
  enrolmentSource: {
    application: 'Online application',
    staff: 'Added by staff',
    'portal-booking': 'Booked in the portal',
  },
  student: {
    active: 'Active',
    inactive: 'Inactive',
    suspended: 'Suspended',
    alumni: 'Past student',
  },
  portal: { none: 'Off', active: 'On', suspended: 'Suspended' },
  certificate: { valid: 'Valid', revoked: 'Cancelled' },
  resourceType: { document: 'Document', video: 'Video', link: 'Link', image: 'Image' },
  audience: { all: 'All students', intake: 'One intake', course: 'One course' },
  article: {
    article: 'Article',
    course: 'Course',
    event: 'Event',
    download: 'Download',
    page: 'Page',
  },
  mpesaType: { phone: 'Phone', till: 'Till', paybill: 'Paybill' },
}
export const options = (group: string, ...only: string[]) =>
  Object.entries(LABELS[group])
    .filter(([value]) => !only.length || only.includes(value))
    .map(([value, label]) => ({ value, label }))
export const label = (group: string, value: unknown) =>
  LABELS[group]?.[String(value)] || String(value ?? '')

const GREEN = 'Confirmed Open On website Active Valid Sent Completed In portal Paid Issued On'
const tones: Record<string, string> = {
  New: 'warn',
  'To confirm': 'warn',
  'Waiting for payment': 'warn',
  'Payment sent': 'warn',
  'In progress': 'warn',
  Running: 'warn',
  Rejected: 'late',
}
for (const name of ['On website', 'In portal', ...GREEN.split(' ')]) tones[name] = 'good'
/** Green, amber, red or grey, from statusColours in fields.json. */
export const tone = (text: string) => tones[text] || 'off'

export const money = (currency: string | null | undefined, amount: number | null | undefined) =>
  `${currency || 'KES'} ${Number(amount || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`
export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`
export const firstName = (name?: string | null) => (name || '').trim().split(/\s+/)[0] || ''
export const linesOf = (value: unknown) =>
  String(value ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
/** PAY-2. */
export const CASH_MESSAGE = 'Only a super admin can accept cash payments'

/** News in one line, for the dashboard and the notifications. */
const by: Record<string, string> = { Cash: 'in cash', 'Bank transfer': 'by bank transfer' }
export const paidBy = (method?: string | null) => by[method || ''] || `by ${method || 'M-Pesa'}`
export const ASKED: Record<string, { did: string; from: string }> = {
  general: { did: 'sent a message', from: 'From the contact form' },
  'corporate-training': { did: 'asked about team training', from: 'From the team training form' },
  'site-survey': { did: 'asked for a site survey', from: 'From the site survey form' },
}
