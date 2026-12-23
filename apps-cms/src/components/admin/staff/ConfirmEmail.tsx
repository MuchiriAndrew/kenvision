import { MinimalTemplate } from '@payloadcms/next/templates'
import type { AdminViewServerProps } from 'payload'
import React from 'react'
import { Logo } from '../Brand'
import { one } from '../list/Table'
import { ConfirmForm } from './ConfirmForm'

/** The link in the email about a new sign-in address. A button makes the change, so an email scanner cannot. */
export const ConfirmEmail = ({ initPageResult, searchParams }: AdminViewServerProps) => (
  <MinimalTemplate className="kv-door">
    <Logo />
    <section className="kv-card">
      <ConfirmForm
        loginURL={`${initPageResult.req.payload.config.routes.admin}`}
        token={one((searchParams as any)?.token)}
      />
    </section>
  </MinimalTemplate>
)
