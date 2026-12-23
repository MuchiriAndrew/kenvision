'use client'
import {
  Link,
  useConfig,
  useDocumentInfo,
  useDocumentTitle,
  useEditDepth,
  useFormFields,
  useFormModified,
} from '@payloadcms/ui'
import React, { useEffect } from 'react'
import { LISTS } from '../../../lib/bin'

/** Payload's tabs do not say that they are tabs. This tells screen readers. */
const useTabRoles = (count?: number | null) =>
  useEffect(() => {
    const list = document.querySelector('.template-default__wrap .tabs-field__tabs')
    if (!list) return
    const mark = () => {
      list.setAttribute('role', 'tablist')
      list.querySelectorAll('.tabs-field__tab-button').forEach((button) => {
        button.setAttribute('role', 'tab')
        const active = button.classList.contains('tabs-field__tab-button--active')
        button.setAttribute('aria-selected', String(active))
        if (count != null && button.firstChild?.textContent === 'Class list')
          button.setAttribute('data-count', String(count))
      })
    }
    mark()
    const watcher = new MutationObserver(mark)
    watcher.observe(list, { attributeFilter: ['class'], childList: true, subtree: true })
    return () => watcher.disconnect()
  }, [count])

export const Header = () => {
  const { id, collectionSlug = '' } = useDocumentInfo()
  const { title } = useDocumentTitle()
  const { config, getEntityConfig } = useConfig()
  const depth = useEditDepth()
  const modified = useFormModified()
  const taken = useFormFields(([fields]) =>
    collectionSlug === 'intakes' ? (fields.seatsTaken?.value as number) : null,
  )
  const payer = useFormFields(([fields]) => fields.payerName?.value as string | undefined)
  useTabRoles(taken)
  const plural = String(getEntityConfig({ collectionSlug })?.labels?.plural || 'the list')
  const singular = String(getEntityConfig({ collectionSlug })?.labels?.singular || 'record')
  const words = LISTS[collectionSlug]
  const heading = !id
    ? words?.add || `Add a ${singular.toLowerCase()}`
    : collectionSlug === 'payments'
      ? `Payment from ${payer || 'an unknown payer'}`
      : title
  const unsaved = modified && (
    <span className="kv-unsaved" role="status">
      You have unsaved changes
    </span>
  )
  // In a drawer Payload shows its own title and a way to close it.
  if (depth > 1) return unsaved
  return (
    <React.Fragment>
      <div className="kv-doc-heading">
        <Link href={`${config.routes.admin}/collections/${collectionSlug}`} prefetch={false}>
          Back to {plural.toLowerCase()}
        </Link>
        <h1>{heading}</h1>
      </div>
      {unsaved}
    </React.Fragment>
  )
}
