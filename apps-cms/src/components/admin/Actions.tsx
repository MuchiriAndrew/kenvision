'use client'
import React, { useState } from 'react'
import { useDocumentInfo, useAuth } from '@payloadcms/ui'
export const useAdminAction = () => {
  const { id, data } = useDocumentInfo()
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)
  const run = async (path: string, body: Record<string, unknown>) => {
    setBusy(true)
    setMessage('')
    setFailed(false)
    try {
      const response = await fetch(path, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
      const result = await response.json()
      if (!response.ok)
        throw new Error(
          result.errors?.[0]?.message || result.error || result.message || 'The action could not be completed.',
        )
      setMessage('Saved successfully. Refreshing this record…')
      window.location.reload()
    } catch (error) {
      setFailed(true)
      setMessage(error instanceof Error ? error.message : 'The action could not be completed.')
    } finally {
      setBusy(false)
    }
  }
  const role = (user as { role?: string } | null)?.role
  return {
    id,
    data,
    busy,
    message,
    failed,
    run,
    role,
    allowed: ['super-admin', 'admin', 'registrar', 'finance'].includes(role || ''),
  }
}
export const Feedback = ({ message, failed }: { message: string; failed: boolean }) =>
  message ? (
    <p
      role={failed ? 'alert' : 'status'}
      style={{ color: failed ? 'var(--theme-error-600)' : 'var(--kv-brand)' }}
    >
      {message}
    </p>
  ) : null
