import { APIError, type PayloadRequest } from 'payload'
import { idOf, isStaff } from '../access/roles'
import { withContext } from './context'

/**
 * Marks what a private file is for, which decides the staff who may open it.
 * A person can only use a file they can open already, so choosing one never gives them somebody else's.
 */
export async function claimFile(req: PayloadRequest, chosen: unknown, purpose: 'receipt' | 'certificate') {
  const cms = req.payload as any
  const id = idOf(chosen)
  const { docs } = await cms.find({
    collection: 'files',
    where: { id: { equals: id } },
    depth: 0,
    limit: 1,
    overrideAccess: !isStaff(req.user),
    req,
  })
  if (!docs[0]) throw new APIError('You can’t use this file. Upload your own copy', 403)
  if (docs[0].purpose !== purpose)
    await cms.update({
      collection: 'files',
      id,
      data: { purpose },
      depth: 0,
      overrideAccess: true,
      req: withContext(req, { history: false }),
    })
}
