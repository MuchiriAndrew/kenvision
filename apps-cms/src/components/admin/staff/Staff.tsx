import type { AdminViewServerProps } from 'payload'
import React from 'react'
import { idOf, isSuper, ROLE_LABELS, roleOf, sectionsOf } from '../../../access/roles'
import { formatDate } from '../../../lib/dates'
import { photoOf } from '../../../lib/staff'
import { one } from '../list/Table'
import { Screen } from '../ui/Screen'
import { StaffAccess } from './StaffAccess'

export const Staff = (props: AdminViewServerProps) => (
  <Screen allowed={isSuper} props={props}>
    {async (req) => {
      const cms = req.payload as any
      const [users, invitations] = await Promise.all([
        cms.find({
          collection: 'users',
          where: { and: [{ role: { not_equals: 'student' } }, { removedAt: { exists: false } }] },
          sort: 'fullName',
          pagination: false,
          depth: 0,
          overrideAccess: true,
          req,
        }),
        cms.find({
          collection: 'staff-invitations',
          where: { and: [{ acceptedAt: { exists: false } }, { cancelledAt: { exists: false } }] },
          sort: 'createdAt',
          pagination: false,
          depth: 0,
          overrideAccess: true,
          req,
        }),
      ])
      return (
        <StaffAccess
          invitations={invitations.docs.map((item: any) => ({
            id: item.id,
            name: item.fullName,
            email: item.email,
            role: ROLE_LABELS[item.role] || '',
            expired: new Date(item.expiresAt).getTime() < Date.now(),
            until: formatDate(item.expiresAt),
          }))}
          me={req.user!.id}
          people={await Promise.all(
            users.docs.map(async (user: any) => ({
              id: user.id,
              name: user.fullName || user.email,
              email: user.email,
              role: roleOf(user),
              sections: sectionsOf(user),
              photo: await photoOf(req, idOf(user.photo)),
            })),
          )}
          start={one((props.searchParams as any)?.person)}
        />
      )
    }}
  </Screen>
)
