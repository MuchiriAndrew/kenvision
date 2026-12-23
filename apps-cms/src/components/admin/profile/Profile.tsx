import { redirect } from 'next/navigation'
import type { AdminViewServerProps } from 'payload'
import React from 'react'
import { idOf, isStaff, ROLE_LABELS, roleOf } from '../../../access/roles'
import { photoOf } from '../../../lib/staff'
import { one } from '../list/Table'
import { ProfileForm } from './ProfileForm'

/** Payload already puts the frame around the account page. */
export const Profile = async ({ initPageResult, searchParams }: AdminViewServerProps) => {
  const { req } = initPageResult
  const user = req.user as any
  if (!isStaff(user)) redirect(`${req.payload.config.routes.admin}/login`)
  return (
    <div className="kv-page">
      <ProfileForm
        person={{
          fullName: user.fullName || '',
          phone: user.phone || '',
          email: user.email,
          role: ROLE_LABELS[roleOf(user)] || '',
          emailOnPayment: Boolean(user.emailOnPayment),
          emailOnApplication: Boolean(user.emailOnApplication),
          emailOnEnquiry: Boolean(user.emailOnEnquiry),
          emailOnIntakeFull: Boolean(user.emailOnIntakeFull),
        }}
        photo={await photoOf(req, idOf(user.photo))}
        start={one((searchParams as any)?.tab)}
      />
    </div>
  )
}
