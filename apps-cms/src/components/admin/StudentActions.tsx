'use client'
import React from 'react'
import { Feedback, useAdminAction } from './Actions'
export const StudentActions = () => {
  const action = useAdminAction()
  if (!action.id || !['super-admin', 'admin', 'registrar'].includes(action.role || '')) return null
  const suspended = action.data?.access?.portalAccess === 'suspended'
  return (
    <section className="kv-admin-action">
      <h3>Student account</h3>
      <p>
        Send a fresh password setup link, or change portal access. Suspending access takes effect on
        the next session request.
      </p>
      <div className="kv-admin-action__buttons">
        <button
          type="button"
          disabled={action.busy}
          onClick={() => action.run(`/api/students/${action.id}/invite`, {})}
        >
          Resend set-password email
        </button>
        <button
          type="button"
          className="kv-secondary"
          disabled={action.busy}
          onClick={() =>
            action.run(`/api/students/${action.id}/access`, {
              portalAccess: suspended ? 'active' : 'suspended',
            })
          }
        >
          {suspended ? 'Reactivate portal' : 'Suspend portal'}
        </button>
      </div>
      <Feedback message={action.message} failed={action.failed} />
    </section>
  )
}
