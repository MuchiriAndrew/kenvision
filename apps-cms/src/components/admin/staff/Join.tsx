import { MinimalTemplate } from '@payloadcms/next/templates'
import type { AdminViewServerProps } from 'payload'
import React from 'react'
import { readInvitation } from '../../../lib/staff'
import { Logo } from '../Brand'
import { one } from '../list/Table'
import { JoinForm } from './JoinForm'

/** Where the link in an invitation leads. It needs no sign-in, only a link that still works. */
export const Join = async ({ initPageResult, searchParams }: AdminViewServerProps) => {
  const { req } = initPageResult
  const token = one((searchParams as any)?.token)
  const invitation = await readInvitation(req, token)
  return (
    <MinimalTemplate className="kv-door">
      <Logo />
      <section className="kv-card">
        {invitation ? (
          <JoinForm
            email={invitation.email}
            loginURL={`${req.payload.config.routes.admin}/login`}
            name={invitation.fullName}
            token={token}
          />
        ) : (
          <React.Fragment>
            <h1>This link does not work</h1>
            <p>It has expired or was already used. Ask a super admin for a new one.</p>
            <a className="kv-link" href={`${req.payload.config.routes.admin}/login`}>
              Go to staff sign-in
            </a>
          </React.Fragment>
        )}
      </section>
    </MinimalTemplate>
  )
}
