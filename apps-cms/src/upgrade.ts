import 'dotenv/config'
import { getPayload } from 'payload'
import config from './payload.config'
const payload = await getPayload({ config })
const cms = payload as any
// This script is for the existing development database after schema push. It never deletes data.
const users = await cms.find({ collection: 'users', limit: 10000, overrideAccess: true })
for (const user of users.docs)
  if (user.role === 'admin')
    await cms.update({
      collection: 'users',
      id: user.id,
      data: { role: 'super-admin', fullName: user.fullName || user.email },
      overrideAccess: true,
    })
const intakes = await cms.find({ collection: 'intakes', limit: 10000, overrideAccess: true })
for (const intake of intakes.docs)
  if (!intake.slug)
    await cms.update({
      collection: 'intakes',
      id: intake.id,
      data: {
        slug: (intake.code || intake.name + '-' + intake.id)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-'),
      },
      overrideAccess: true,
    })
console.info('Legacy roles and intake slugs upgraded without deleting data.')
await payload.destroy()
process.exit(0)
