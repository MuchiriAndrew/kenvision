'use client'
import React, { useState } from 'react'
import { firstName } from '../../../lib/text'
import { Problem, send, TextInput, useAction } from '../ui/kit'

export const JoinForm = ({ name, email, token, loginURL }: { name: string; email: string; token: string; loginURL: string }) => {
  const [password, setPassword] = useState('')
  const [wrong, setWrong] = useState('')
  const [done, setDone] = useState(false)
  const { busy, error, run } = useAction()
  if (done)
    return (
      <React.Fragment>
        <h1>You are ready to sign in</h1>
        <p>Your password is set. Sign in with {email}.</p>
        <a className="kv-b1" href={loginURL}>
          Go to staff sign-in
        </a>
      </React.Fragment>
    )
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        if (password.length < 12) return setWrong('Use at least 12 characters')
        void run(async () => {
          await send('/staff/join', { token, password })
          setDone(true)
        })
      }}
    >
      <h1>Welcome, {firstName(name)}</h1>
      <p>Choose a password for the Kenvision CMS. You will sign in with {email}.</p>
      <input autoComplete="username" hidden readOnly type="email" value={email} />
      <TextInput
        autoComplete="new-password"
        error={wrong}
        help="At least 12 characters"
        label="New password"
        onChange={(value) => {
          setPassword(value)
          setWrong('')
        }}
        type="password"
        value={password}
      />
      <Problem>{error}</Problem>
      <button className="kv-b1" disabled={busy} type="submit">
        {busy ? 'Saving…' : 'Set my password'}
      </button>
    </form>
  )
}
