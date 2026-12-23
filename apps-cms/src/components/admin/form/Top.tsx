'use client'
import { useAllFormFields, useConfig, useDocumentInfo, useEditDepth, useFormSubmitted } from '@payloadcms/ui'
import React from 'react'
import { Mistakes } from '../ui/kit'
import { goTo, mistakesIn } from './state'

/** What to fix before saving, and which fields are needed. */
export const Top = ({ note = true }: { note?: boolean }) => {
  const [state] = useAllFormFields()
  const submitted = useFormSubmitted()
  const { collectionSlug } = useDocumentInfo()
  const { config, getEntityConfig } = useConfig()
  const depth = useEditDepth()
  const fields = getEntityConfig({ collectionSlug: collectionSlug || '' })?.fields || []
  return (
    <div className="kv-top-note">
      {submitted && depth < 2 && (
        <Mistakes
          items={mistakesIn(state, fields, config.blocksMap)}
          onGo={(path) => goTo(fields, path)}
        />
      )}
      {note && <p>Fields marked * are needed.</p>}
    </div>
  )
}
