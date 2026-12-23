import type { PayloadRequest, ServerProps } from 'payload'
import React from 'react'
import { can, idOf, isStaff, isSuper } from '../../../access/roles'
import { unreadFor } from '../../../lib/notify'
import { photoOf } from '../../../lib/staff'
import { FrameClient } from './FrameClient'
import { FRAME_PREFERENCE, initialsOf, menu, type FramePreference, type VisibleGroup } from './menu'

/** Replaces Payload's menu. Renders the side menu and the top bar around every page. */
export const Frame = async (props: ServerProps) => {
  const { payload, permissions, req, visibleEntities } = props as ServerProps & {
    req?: PayloadRequest
    visibleEntities: { collections: string[]; globals: string[] }
  }
  if (!req || !isStaff(req.user) || !req.user) return null
  const { user } = req
  const adminRoute = payload.config.routes.admin

  const groups: VisibleGroup[] = await Promise.all(
    menu.map(async (group) => ({
      id: group.id,
      label: group.label,
      items: await Promise.all(
        group.items
          .filter((item) => {
            if (item.superAdminOnly && !isSuper(user)) return false
            if (item.section && !can(user, item.section)) return false
            // Much of the website is readable by anyone, so only the right to change it counts.
            if (item.collection)
              return (
                visibleEntities.collections.includes(item.collection) &&
                Boolean(permissions?.collections?.[item.collection]?.read) &&
                Boolean(permissions?.collections?.[item.collection]?.update)
              )
            return true
          })
          .map(async (item) => ({
            id: item.id,
            label: item.label,
            href: item.collection
              ? `${adminRoute}/collections/${item.collection}`
              : `${adminRoute}${item.path || ''}`,
            count:
              item.collection && item.waiting
                ? (
                    await payload.count({
                      collection: item.collection as 'applications',
                      where: item.waiting,
                      overrideAccess: false,
                      req,
                    })
                  ).totalDocs
                : 0,
          })),
      ),
    })),
  )

  const saved = await payload.find({
    collection: 'payload-preferences',
    where: {
      and: [
        { key: { equals: FRAME_PREFERENCE } },
        { 'user.relationTo': { equals: user.collection } },
        { 'user.value': { equals: user.id } },
      ],
    },
    depth: 0,
    limit: 1,
    pagination: false,
    req,
  })

  const [unread, photo] = await Promise.all([unreadFor(req), photoOf(req, idOf((user as any).photo))])
  const person = user as { fullName?: string | null; email?: string | null }
  return (
    <FrameClient
      adminRoute={adminRoute}
      groups={groups.filter((group) => group.items.length)}
      initials={initialsOf(person.fullName, person.email)}
      preference={(saved.docs[0]?.value as FramePreference) || {}}
      photo={photo}
      siteURL={process.env.SITE_URL || 'http://localhost:3000'}
      unread={unread}
      userID={String(user.id)}
    />
  )
}
