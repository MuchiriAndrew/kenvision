'use client'
import React, { useState } from 'react'
import { ROLE_LABELS, ROLE_SECTIONS, SECTIONS, type Section } from '../../../access/roles'
import { firstName } from '../../../lib/text'
import { EMAIL_MESSAGE, validEmail } from '../../../lib/words'
import { Person } from '../ui/Photo'
import { Ask, Chip, Choices, Dialog, Problem, reloadWith, send, TextInput, Tick, useAction, useLeave } from '../ui/kit'

type Member = { id: number | string; name: string; email: string; role: string; sections: Section[]; photo?: string }
type Invitation = { id: number | string; name: string; email: string; role: string; expired: boolean; until: string }
const ROLES = Object.keys(ROLE_SECTIONS)
const same = (a: Section[], b: Section[]) => a.length === b.length && a.every((value) => b.includes(value))
/** STAFF-2: the ticks decide which role it is. */
const roleFor = (sections: Section[]) => ROLES.find((role) => same(ROLE_SECTIONS[role], sections)) || 'custom'

export const StaffAccess = ({ people, invitations, me, start }: { people: Member[]; invitations: Invitation[]; me: number | string; start: string }) => {
  const [chosen, setChosen] = useState(
    () => (people.find((p) => String(p.id) === start) || people.find((p) => p.role !== 'super-admin') || people[0]).id,
  )
  const person = people.find((p) => p.id === chosen)!
  const [draft, setDraft] = useState<{ role: string; sections: Section[] }>(person)
  const [dialog, setDialog] = useState<'add' | 'remove' | 'cancel' | null>(null)
  const [waiting, setWaiting] = useState<Invitation | null>(null)
  const [next, setNext] = useState<Member | null>(null)
  const { busy, error, run } = useAction()
  const again = useAction()
  const supers = people.filter((p) => p.role === 'super-admin')
  const last = person.role === 'super-admin' && supers.length === 1
  const isSuper = draft.role === 'super-admin'
  const modified = draft.role !== person.role || (!isSuper && !same(draft.sections, person.sections))

  const open = (to: Member) => {
    setChosen(to.id)
    setDraft(to)
    setNext(null)
  }
  const save = (leaving = false) =>
    run(async () => {
      await send(`/staff/${person.id}/access`, { role: draft.role, sections: draft.sections })
      if (!leaving) {
        const address = new URL(window.location.href)
        address.searchParams.set('person', String(person.id))
        window.history.replaceState(null, '', address)
        reloadWith(`Saved what ${firstName(person.name)} can use.`)
      }
    })
  const leave = useLeave(modified && !busy, () => save(true))
  const tick = (section: Section, on: boolean) => {
    const sections = SECTIONS.map((s) => s.value).filter((value) => (value === section ? on : draft.sections.includes(value)))
    setDraft({ role: roleFor(sections), sections })
  }

  return (
    <React.Fragment>
      <header className="kv-heading">
        <div>
          <h1>Staff access</h1>
          <p>Choose what each person can open. Everything else is hidden from their menu.</p>
        </div>
        <div className="kv-heading__actions">
          <button className="kv-b1" disabled={!modified || busy} onClick={() => void save()} type="button">
            {busy ? 'Saving…' : 'Save changes'}
          </button>
          <button className="kv-b1" onClick={() => setDialog('add')} type="button">
            Add a staff member
          </button>
        </div>
      </header>
      <Problem>{error}</Problem>
      <div className="kv-staff">
        <section aria-label="People" className="kv-card kv-staff__people">
          {people.map((item) => (
            <button
              aria-pressed={item.id === chosen}
              className="kv-staff__person"
              key={item.id}
              onClick={() => item.id !== chosen && (modified ? setNext(item) : open(item))}
              type="button"
            >
              <Person email={item.email} name={item.name} photo={item.photo} />
              <span>
                <strong>{item.name}</strong>
                <span className="kv-mute">
                  {ROLE_LABELS[item.id === chosen ? draft.role : item.role]}
                  {item.id === me && ', you'}
                </span>
              </span>
            </button>
          ))}
          {invitations.map((item) => (
            <div className="kv-staff__invited" key={`invitation-${item.id}`}>
              <strong>{item.name}</strong>
              <span className="kv-mute">
                {item.role} · {item.email}
              </span>
              <span>
                <Chip kind={item.expired ? 'late' : 'warn'}>{item.expired ? 'Link expired' : 'Invited'}</Chip>
                {!item.expired && <span className="kv-mute"> Works until {item.until}</span>}
              </span>
              <span className="kv-staff__links">
                <button
                  className="kv-link"
                  disabled={again.busy}
                  onClick={() =>
                    void again.run(async () => {
                      const { emailFailed } = await send(`/staff/invitations/${item.id}/resend`)
                      if (emailFailed) throw new Error('The email could not be sent. Try again later.')
                      reloadWith(`Invitation sent to ${item.name} again.`)
                    })
                  }
                  type="button"
                >
                  Send it again
                </button>
                <button
                  className="kv-red"
                  onClick={() => {
                    setWaiting(item)
                    setDialog('cancel')
                  }}
                  type="button"
                >
                  Cancel it
                </button>
              </span>
            </div>
          ))}
          <Problem>{again.error}</Problem>
        </section>
        <section className="kv-card">
          <h2>What {person.name} can use</h2>
          {person.role === 'super-admin' && isSuper ? (
            <p className="kv-mute">
              A super admin can use everything, including website settings, staff access and the change history.
            </p>
          ) : (
            <p className="kv-mute">Start from a role, then tick or untick anything.</p>
          )}
          {!last && (
            <div aria-label="Role" className="kv-choices" role="group">
              {[...ROLES, 'super-admin'].map((role) => (
                <button
                  aria-pressed={draft.role === role}
                  className="kv-choice"
                  disabled={role === 'super-admin' ? false : person.id === me}
                  key={role}
                  onClick={() =>
                    setDraft(
                      role === 'super-admin'
                        ? { role, sections: SECTIONS.map((s) => s.value) }
                        : { role, sections: ROLE_SECTIONS[role] },
                    )
                  }
                  type="button"
                >
                  {ROLE_LABELS[role]}
                </button>
              ))}
            </div>
          )}
          {last && <p>This is the only super admin, so their access can’t be changed.</p>}
          {!isSuper && (
            <React.Fragment>
              <div className="kv-ticks">
                {SECTIONS.map((section) => (
                  <Tick
                    checked={draft.sections.includes(section.value)}
                    key={section.value}
                    label={section.label}
                    onChange={(on) => tick(section.value, on)}
                  />
                ))}
              </div>
              <p className="kv-notice">
                Only a super admin can accept cash payments and see the change history. These can’t be switched on
                for office staff.
              </p>
            </React.Fragment>
          )}
          {person.id !== me && !last && (
            <div className="kv-staff__remove">
              <button className="kv-red" onClick={() => setDialog('remove')} type="button">
                Remove from the CMS
              </button>
            </div>
          )}
        </section>
      </div>
      {dialog === 'add' && <Add onClose={() => setDialog(null)} />}
      {dialog === 'remove' && (
        <Ask
          danger
          no="Keep them"
          onClose={() => setDialog(null)}
          onYes={async () => {
            await send(`/staff/${person.id}/remove`)
            reloadWith(`${person.name} was removed from the CMS.`)
          }}
          title={`Remove ${person.name} from the CMS?`}
          yes="Remove"
        >
          <p>
            They are signed out straight away and can’t sign in again. Everything they did stays in the change
            history.
          </p>
        </Ask>
      )}
      {dialog === 'cancel' && waiting && (
        <Ask
          danger
          no="Keep it"
          onClose={() => setDialog(null)}
          onYes={async () => {
            await send(`/staff/invitations/${waiting.id}/cancel`)
            reloadWith(`${waiting.name}’s invitation was cancelled.`)
          }}
          title={`Cancel ${waiting.name}’s invitation?`}
          yes="Cancel the invitation"
        >
          <p>The link in their email stops working. You can invite them again later.</p>
        </Ask>
      )}
      {next && (
        <Dialog onClose={() => setNext(null)} title="Save your changes first?">
          <p>You changed what {person.name} can use and did not save it.</p>
          <div className="kv-buttons">
            <button
              className="kv-b1"
              disabled={busy}
              onClick={async () => {
                if (await save(true)) {
                  const address = new URL(window.location.href)
                  address.searchParams.set('person', String(next.id))
                  window.history.replaceState(null, '', address)
                  reloadWith(`Saved what ${firstName(person.name)} can use.`)
                } else setNext(null)
              }}
              type="button"
            >
              Save changes
            </button>
            <button className="kv-b2" onClick={() => open(next)} type="button">
              Leave without saving
            </button>
            <button className="kv-b2" onClick={() => setNext(null)} type="button">
              Stay here
            </button>
          </div>
        </Dialog>
      )}
      {leave}
    </React.Fragment>
  )
}

/** STAFF-5. */
const Add = ({ onClose }: { onClose: () => void }) => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('')
  const [tried, setTried] = useState(false)
  const { busy, error, run } = useAction()
  const wrong = {
    name: name.trim() ? '' : 'Add their name',
    email: !email.trim() ? 'Add their email' : validEmail(email.trim()) ? '' : EMAIL_MESSAGE,
    role: role ? '' : 'Choose what they do',
  }
  return (
    <Dialog onClose={onClose} title="Add a staff member">
      <p>We email them a link to set their own password. It works for 7 days.</p>
      <TextInput error={tried ? wrong.name : ''} label="Full name" onChange={setName} value={name} />
      <TextInput error={tried ? wrong.email : ''} label="Work email" onChange={setEmail} type="email" value={email} />
      <Choices
        error={tried ? wrong.role : ''}
        label="What they do"
        onChange={setRole}
        options={[...ROLES, 'super-admin'].map((value) => ({ value, label: ROLE_LABELS[value] }))}
        value={role}
      />
      {role === 'super-admin' && <p className="kv-notice">A super admin can use and change everything, including who else can.</p>}
      <Problem>{error}</Problem>
      <div className="kv-buttons">
        <button
          className="kv-b1"
          disabled={busy}
          onClick={() => {
            setTried(true)
            if (Object.values(wrong).some(Boolean)) return
            void run(async () => {
              const { emailFailed } = await send('/staff/invite', { fullName: name, email, role })
              if (emailFailed)
                reloadWith(`${name} is on the list, but the email could not be sent. Choose “Send it again”.`, 'warning')
              else reloadWith(`Invitation sent to ${email.trim()}.`)
            })
          }}
          type="button"
        >
          Send invitation
        </button>
        <button className="kv-b2" onClick={onClose} type="button">
          Cancel
        </button>
      </div>
    </Dialog>
  )
}
