'use client'
import { useTheme } from '@payloadcms/ui'
import React, { useRef, useState } from 'react'
import { EMAIL_MESSAGE, validEmail } from '../../../lib/words'
import { Person } from '../ui/Photo'
import { Choices, Mistakes, Problem, reloadWith, send, Tabs, TextInput, Tick, useAction, useLeave, type Mistake } from '../ui/kit'

type Details = {
  fullName: string
  phone: string
  email: string
  role: string
  emailOnPayment: boolean
  emailOnApplication: boolean
  emailOnEnquiry: boolean
  emailOnIntakeFull: boolean
}
const TABS = [
  { id: 'details', label: 'My details' },
  { id: 'password', label: 'Password' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'notifications', label: 'Notifications' },
]
const ALERTS = [
  ['emailOnPayment', 'A payment is waiting to be confirmed'],
  ['emailOnApplication', 'Someone applies for a class'],
  ['emailOnEnquiry', 'A new enquiry comes in'],
  ['emailOnIntakeFull', 'An intake is full'],
] as const

export const ProfileForm = ({ person, photo, start }: { person: Details; photo?: string; start: string }) => {
  const [tab, setTab] = useState(TABS.some((item) => item.id === start) ? start : 'details')
  const [now, setNow] = useState(person)
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [mistakes, setMistakes] = useState<Mistake[]>([])
  const { busy, error, run } = useAction()
  const picture = useAction()
  const file = useRef<HTMLInputElement>(null)
  const { setTheme, theme } = useTheme()

  const changed = (Object.keys(person) as (keyof Details)[]).filter((key) => now[key] !== person[key])
  const modified = changed.length > 0 || Boolean(current || password)
  const set = (change: Partial<Details>) => {
    setNow({ ...now, ...change })
    setMistakes(mistakes.filter((item) => !(item.id in change)))
  }
  const wrong = (id: string) => mistakes.find((item) => item.id === id)?.message
  const show = (list: Mistake[]) => {
    setMistakes(list)
    if (!list.length) return
    go(list[0].id)
  }
  const go = (id: string) => {
    setTab(['current', 'password'].includes(id) ? 'password' : 'details')
    setTimeout(() => document.getElementById(id)?.focus(), 0)
  }
  const save = async (leaving = false) => {
    const found: Mistake[] = []
    if (!now.fullName.trim()) found.push({ id: 'fullName', label: 'Full name', message: 'Add your name' })
    if (!now.email.trim()) found.push({ id: 'email', label: 'Sign-in email', message: 'Add your email' })
    else if (!validEmail(now.email.trim())) found.push({ id: 'email', label: 'Sign-in email', message: EMAIL_MESSAGE })
    if (current || password) {
      if (!current) found.push({ id: 'current', label: 'Current password', message: 'Enter your current password' })
      if (password.length < 12) found.push({ id: 'password', label: 'New password', message: 'Use at least 12 characters' })
    }
    show(found)
    if (found.length) return false
    return run(async () => {
      if (current || password)
        try {
          await send('/profile/password', { current, password })
          setCurrent('')
          setPassword('')
        } catch (problem: any) {
          const old = /current password/.test(problem.message)
          show([{ id: old ? 'current' : 'password', label: old ? 'Current password' : 'New password', message: problem.message }])
          throw problem
        }
      let message: string | undefined
      if (changed.length)
        message = (await send('/profile', Object.fromEntries(changed.map((key) => [key, now[key]])))).message
      if (!leaving) reloadWith(message || 'Your changes are saved.')
    })
  }
  const leave = useLeave(modified && !busy, () => save(true))
  const upload = (chosen?: File) =>
    chosen &&
    void picture.run(async () => {
      if (!['image/jpeg', 'image/png'].includes(chosen.type)) throw new Error('Choose a JPG or PNG photo')
      if (chosen.size > 5 * 1024 * 1024) throw new Error('Choose a photo up to 5 MB')
      const body = new FormData()
      body.append('file', chosen)
      await send('/profile/photo', body)
      reloadWith('Your photo is saved.')
    })

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        if (modified) void save()
      }}
    >
      <header className="kv-heading">
        <div>
          <h1>My profile</h1>
          <p>Your own account. Nothing here changes the website.</p>
        </div>
        <div className="kv-heading__actions">
          {modified && (
            <span className="kv-unsaved" role="status">
              You have unsaved changes
            </span>
          )}
          <button className="kv-b1" disabled={!modified || busy} type="submit">
            {busy ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </header>
      <Tabs current={tab} items={TABS} label="My profile" onChange={setTab} />
      <Mistakes items={mistakes} onGo={go} />
      {!mistakes.length && <Problem>{error}</Problem>}
      <div aria-labelledby={`tab-${tab}`} className="kv-panel" id={`panel-${tab}`} role="tabpanel">
        {tab === 'details' && (
          <React.Fragment>
            <section className="kv-card kv-photo">
              <Person big email={person.email} name={person.fullName} photo={photo} />
              <div>
                <h2>Profile photo</h2>
                <p className="kv-mute">
                  Other staff see this next to your name. JPG or PNG, up to 5 MB. A square one works best.
                </p>
                <div className="kv-buttons">
                  <button className="kv-b2" disabled={picture.busy || modified} onClick={() => file.current?.click()} type="button">
                    {picture.busy ? 'Saving…' : photo ? 'Change the photo' : 'Add a photo'}
                  </button>
                  {photo && (
                    <button
                      className="kv-red"
                      disabled={picture.busy || modified}
                      onClick={() =>
                        void picture.run(async () => {
                          await send('/profile/photo/remove')
                          reloadWith('Your photo was removed.')
                        })
                      }
                      type="button"
                    >
                      Remove
                    </button>
                  )}
                </div>
                {modified && <p className="kv-field__help">Save your changes first.</p>}
                <input
                  accept="image/jpeg,image/png"
                  aria-label="Profile photo"
                  hidden
                  onChange={(event) => {
                    upload(event.target.files?.[0])
                    event.target.value = ''
                  }}
                  ref={file}
                  type="file"
                />
                <Problem>{picture.error}</Problem>
              </div>
            </section>
            <section className="kv-card">
              <h2>About you</h2>
              <div className="kv-grid">
                <TextInput autoComplete="name" error={wrong('fullName')} id="fullName" label="Full name" needed onChange={(fullName) => set({ fullName })} value={now.fullName} />
                <TextInput autoComplete="tel" id="phone" label="Phone" onChange={(phone) => set({ phone })} type="tel" value={now.phone} />
                <TextInput autoComplete="email" error={wrong('email')} help="We will email you to confirm a change." id="email" label="Sign-in email" needed onChange={(email) => set({ email })} type="email" value={now.email} />
                <div className="kv-field">
                  <span className="kv-field__label">Role</span>
                  <p className="kv-field__text">{person.role}</p>
                </div>
              </div>
            </section>
          </React.Fragment>
        )}
        {tab === 'password' && (
          <React.Fragment>
            <section className="kv-card">
              <h2>Change your password</h2>
              <div className="kv-grid">
                <TextInput
                  autoComplete="current-password"
                  error={wrong('current')}
                  id="current"
                  label="Current password"
                  onChange={(value) => {
                    setCurrent(value)
                    setMistakes(mistakes.filter((item) => item.id !== 'current'))
                  }}
                  type="password"
                  value={current}
                />
                <TextInput
                  autoComplete="new-password"
                  error={wrong('password')}
                  help="At least 12 characters"
                  id="password"
                  label="New password"
                  onChange={(value) => {
                    setPassword(value)
                    setMistakes(mistakes.filter((item) => item.id !== 'password'))
                  }}
                  type="password"
                  value={password}
                />
              </div>
            </section>
            <section className="kv-card">
              <h2>Signed-in devices</h2>
              <div className="kv-field">
                <span className="kv-field__label">This browser</span>
                <p className="kv-field__text">Active now</p>
              </div>
              <p className="kv-field__help">Changing your password signs you out everywhere else.</p>
            </section>
          </React.Fragment>
        )}
        {tab === 'appearance' && (
          <section className="kv-card">
            <h2>Colours</h2>
            <Choices
              help="Only changes what you see."
              label="Mode"
              onChange={(value) => setTheme(value as 'dark' | 'light')}
              options={[
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
              value={theme}
            />
          </section>
        )}
        {tab === 'notifications' && (
          <section className="kv-card">
            <h2>Email me when</h2>
            {ALERTS.map(([name, label]) => (
              <Tick checked={now[name]} id={name} key={name} label={label} onChange={(on) => set({ [name]: on })} />
            ))}
          </section>
        )}
      </div>
      {leave}
    </form>
  )
}
