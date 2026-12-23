import type { PayloadRequest } from 'payload'
import { withContext } from './context'

/** Keeps an old address working after a page moves. */
export async function movedAddress(req: PayloadRequest, from: string, to: string) {
  const cms = req.payload as any
  const base = { collection: 'redirects', overrideAccess: true, depth: 0, req: withContext(req, { history: false }) }
  const find = async (where: any) => (await cms.find({ ...base, where, pagination: false })).docs
  // The new address is a real page now, so nothing may send visitors away from it.
  for (const doc of await find({ from: { equals: to } })) await cms.delete({ ...base, id: doc.id })
  // Addresses that already led to the old one go straight to the new one.
  for (const doc of await find({ 'to.url': { equals: from } }))
    await cms.update({ ...base, id: doc.id, data: { to: { ...doc.to, url: to } } })
  if (!(await find({ from: { equals: from } })).length)
    await cms.create({ ...base, data: { from, to: { type: 'custom', url: to } } })
}
