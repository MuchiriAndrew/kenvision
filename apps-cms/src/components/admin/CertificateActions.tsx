'use client'
import React from 'react'
import { Feedback, useAdminAction } from './Actions'
export const CertificateActions = () => {
  const action = useAdminAction()
  if (!action.id || !['super-admin', 'admin', 'registrar'].includes(action.role || '')) return null
  return (
    <section className="kv-admin-action">
      <h3>Issue certificate</h3>
      <p>
        Save the student, course and certificate PDF before issuing. Issuing records the
        verification code and notifies the student.
      </p>
      <button
        type="button"
        disabled={action.busy || !action.data?.certificateFile}
        onClick={() => action.run(`/api/certificates/${action.id}/issue`, {})}
      >
        {action.busy ? 'Issuing…' : 'Issue certificate'}
      </button>
      <Feedback message={action.message} failed={action.failed} />
    </section>
  )
}
