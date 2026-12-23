'use client'
import React, { useState } from 'react'
import { Problem, send, useAction } from '../ui/kit'

export const ConfirmForm = ({ token, loginURL }: { token: string; loginURL: string }) => {
  const [done, setDone] = useState(false)
  const { busy, error, run } = useAction()
  return done ? (
    <React.Fragment>
      <h1>Your email is changed</h1>
      <p>Use the new address the next time you sign in.</p>
      <a className="kv-b1" href={loginURL}>
        Go to the CMS
      </a>
    </React.Fragment>
  ) : (
    <React.Fragment>
      <h1>Confirm your new email</h1>
      <p>After this, you sign in to the Kenvision CMS with the new address.</p>
      <Problem>{error}</Problem>
      <button
        className="kv-b1"
        disabled={busy}
        onClick={() =>
          void run(async () => {
            await send('/profile/confirm-email', { token })
            setDone(true)
          })
        }
        type="button"
      >
        Confirm this email
      </button>
    </React.Fragment>
  )
}
