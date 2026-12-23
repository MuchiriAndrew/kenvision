import type { PayloadRequest } from 'payload'
import { can } from '../access/roles'
import { inOrder, limitsFrom, WAITING, type Task } from './attention'
import { formatWhen } from './dates'
import { ASKED, money, paidBy } from './text'

export const SHOWN = 20
type Item = Task & { collection: string; text: string; detail: string; button: string }

const describe: Record<string, (doc: any) => Omit<Item, 'id' | 'at' | 'kind' | 'collection'>> = {
  payments: (d) => ({
    text: `${d.payerName || 'Someone'} paid ${money(d.currency, d.amount)} ${paidBy(d.method)}`,
    detail: d.intake?.name || 'No class',
    button: 'Check payment',
  }),
  applications: (d) => ({
    text: `${d.applicantName} applied for a class`,
    detail: d.intake?.name || 'No class',
    button: 'Review',
  }),
  enquiries: (d) => {
    const { did, from } = ASKED[d.type || 'general'] || ASKED.general
    return { text: `${d.name} ${did}`, detail: from, button: 'View' }
  },
}
const KIND = { payments: 'payment', applications: 'application', enquiries: 'enquiry' } as const

/** The tasks this person can deal with, most urgent first, and how many there are of each. */
export async function waitingFor(req: PayloadRequest, now = Date.now()) {
  const cms = req.payload as any
  const settings = await cms.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true, req })
  const limits = limitsFrom(settings)
  const counts: Record<string, number> = {}
  const tasks: Item[] = []
  for (const collection of Object.keys(KIND) as (keyof typeof KIND)[]) {
    if (!can(req.user, collection)) continue
    const { docs, totalDocs } = await cms.find({
      collection,
      where: WAITING[collection],
      // The oldest of each kind has the least time left, so these are enough to fill the list.
      sort: 'createdAt',
      limit: SHOWN,
      depth: 1,
      overrideAccess: false,
      user: req.user,
      req,
    })
    counts[collection] = totalDocs
    for (const doc of docs)
      tasks.push({ kind: KIND[collection], id: doc.id, at: doc.createdAt, collection, ...describe[collection](doc) })
  }
  return {
    counts,
    total: Object.values(counts).reduce((sum, n) => sum + n, 0),
    tasks: inOrder(tasks, limits, now)
      .slice(0, SHOWN)
      .map((task) => ({ ...task, detail: `${task.detail} · ${formatWhen(task.at, now)}` })),
  }
}
