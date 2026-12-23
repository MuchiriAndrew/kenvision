import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import type { AdminViewServerProps, PayloadRequest } from 'payload'
import React from 'react'
import { isStaff } from '../../../access/roles'
import { NO_ACCESS } from '../../../lib/admissions'

export const Heading = ({
  title,
  intro,
  children,
}: {
  title: string
  intro?: string
  children?: React.ReactNode
}) => (
  <header className="kv-heading">
    <div>
      <h1>{title}</h1>
      {intro && <p>{intro}</p>}
    </div>
    {children && <div className="kv-heading__actions">{children}</div>}
  </header>
)

/**
 * The frame around our own pages. Payload shows custom pages to anyone who knows the address,
 * so this decides who may see one before anything is read for it.
 */
export const Screen = async ({
  props,
  allowed,
  children,
}: {
  props: AdminViewServerProps
  allowed: (user: PayloadRequest['user']) => boolean
  children: (req: PayloadRequest) => Promise<React.ReactNode>
}) => {
  const { initPageResult, params, searchParams } = props
  const { req, permissions, visibleEntities, locale } = initPageResult
  const { admin } = req.payload.config.routes
  if (!isStaff(req.user)) {
    const path = [admin, ...((params?.segments as string[]) || [])].join('/')
    redirect(`${admin}/login?redirect=${encodeURIComponent(path)}`)
  }
  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={req.payload}
      permissions={permissions}
      req={req}
      searchParams={searchParams}
      user={req.user || undefined}
      visibleEntities={visibleEntities}
    >
      <div className="kv-page">
        {allowed(req.user) ? await children(req) : <Heading intro={NO_ACCESS} title="No access" />}
      </div>
    </DefaultTemplate>
  )
}
