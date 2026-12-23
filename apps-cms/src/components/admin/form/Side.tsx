'use client'
import { useAllFormFields, useAuth, useConfig, useDocumentInfo, useEditDepth, useFormModified } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useCallback, useEffect, useState } from 'react'
import { can, isSuper } from '../../../access/roles'
import { ARCHIVE, DELETE, KEPT } from '../../../lib/bin'
import {
  confirmChecks,
  issueChecks,
  openChecks,
  placeChecks,
  type Check,
} from '../../../lib/checks'
import { formatWhen } from '../../../lib/dates'
import { CASH_MESSAGE, firstName, money } from '../../../lib/text'
import { Icon } from '../frame/Icon'
import { Ask, Problem, reloadWith, send, useAction } from '../ui/kit'
import { CopyIntake } from './CopyIntake'
import { RejectPayment } from './RejectPayment'

const Card = ({ title, children }: { title?: string; children: React.ReactNode }) => (
  <section className="kv-card kv-side-card">
    {title && <h3>{title}</h3>}
    {children}
  </section>
)
const Checks = ({ items }: { items: Check[] }) => (
  <ul className="kv-checks">
    {items.map((item) => (
      <li data-done={item.done} key={item.label}>
        <Icon name={item.done ? 'yes' : 'no'} size={20} />
        {item.label}
        <span className="sr-only">{item.done ? ', done' : ', still to do'}</span>
      </li>
    ))}
  </ul>
)
const done = (items: Check[]) => items.every((item) => item.done)

/** A button that asks the server for something and then shows the page as it is now. */
const Act = ({
  label,
  path,
  said,
  main,
  danger,
  off,
}: {
  label: string
  path: string
  said: (result: any) => { message: string; kind?: 'warning' }
  main?: boolean
  danger?: boolean
  off?: boolean
}) => {
  const { busy, error, run } = useAction()
  return (
    <React.Fragment>
      <button
        className={danger ? 'kv-red' : main ? 'kv-b1' : 'kv-b2'}
        disabled={busy || off}
        onClick={() =>
          void run(async () => {
            const { message, kind } = said(await send(path))
            reloadWith(message, kind)
          })
        }
        type="button"
      >
        {label}
      </button>
      <Problem>{error}</Problem>
    </React.Fragment>
  )
}
const SaveFirst = ({ on }: { on: boolean }) =>
  on ? <p className="kv-field__help">Save your changes first.</p> : null

type Props = { id?: number | string; doc: (path: string) => any; modified: boolean; user: any }

const PaymentCard = ({ id, doc, modified, user }: Props) => {
  const [rejecting, setRejecting] = useState(false)
  const status = doc('status')
  const payment = {
    student: doc('student'),
    application: doc('application'),
    intake: doc('intake'),
    amount: doc('amount'),
    method: doc('method'),
    mpesaCode: doc('mpesaCode'),
  }
  const name = doc('payerName') as string | undefined
  const first = firstName(name) || 'The student'
  const cash = payment.method === 'Cash' && !isSuper(user)
  const reject = (
    <button className="kv-red" disabled={modified || cash} onClick={() => setRejecting(true)} type="button">
      Reject payment
    </button>
  )
  const dialog = rejecting && id && (
    <RejectPayment
      amount={money(doc('currency'), payment.amount)}
      confirmed={status !== 'pending'}
      currency={doc('currency')}
      id={id}
      name={name || ''}
      onClose={() => setRejecting(false)}
      total={payment.amount}
    />
  )
  if (['confirmed', 'paid'].includes(status))
    return (
      <Card title="This payment is confirmed">
        <p className="kv-mute">If that was a mistake, reject it and say why.</p>
        {reject}
        {dialog}
      </Card>
    )
  if (['rejected', 'failed'].includes(status))
    return (
      <Card title="This payment was rejected">
        {doc('rejectionReason') && <p>{doc('rejectionReason')}.</p>}
        <p className="kv-mute">
          Did they send a new code, or was it a mistake? Put it back in the list to check.
        </p>
        <Act
          label="Check it again"
          off={modified || cash}
          path={`/payments/${id}/reopen`}
          said={() => ({ message: 'The payment is back in the list to check.' })}
        />
        {doc('rejectionEmailFailed') && (
          <React.Fragment>
            <Problem>The email to {first} could not be sent.</Problem>
            <Act
              label="Send the email again"
              path={`/payments/${id}/resend-rejection`}
              said={() => ({ message: `Email sent to ${first}.` })}
            />
          </React.Fragment>
        )}
      </Card>
    )
  if (status === 'refunded') return null
  const checks = confirmChecks(payment)
  return (
    <Card title="Before you confirm">
      <Checks items={checks} />
      <p className="kv-mute">Your name and the time are saved with the payment.</p>
      <Act
        label="Confirm payment"
        main
        off={!id || modified || cash || !done(checks)}
        path={`/payments/${id}/confirm`}
        said={(result) =>
          !result.placed
            ? { message: `Payment confirmed, but the place is not. ${result.message}.`, kind: 'warning' }
            : result.emailFailed
              ? {
                  message: 'Payment and place confirmed, but the welcome email could not be sent. Send it again from the student’s page.',
                  kind: 'warning',
                }
              : { message: `Payment confirmed. ${first} has a place in the class.` }
        }
      />
      {!id ? <p className="kv-field__help">Save it first, then confirm it.</p> : <SaveFirst on={modified} />}
      {cash && <p className="kv-field__help">{CASH_MESSAGE}.</p>}
      {id && reject}
      {dialog}
    </Card>
  )
}

const ApplicationCard = ({ id, doc, modified }: Props) => {
  if (['confirmed', 'cancelled', 'rejected'].includes(doc('status'))) return null
  const checks = placeChecks({
    intake: doc('intake'),
    agreedToPolicies: doc('agreedToPolicies'),
    paymentStatus: doc('paymentStatus'),
  })
  return (
    <Card title="Before you confirm the place">
      <Checks items={checks} />
      <p className="kv-mute">Confirming emails the student a link to set their portal password.</p>
      <Act
        label="Confirm place"
        main
        off={modified || !done(checks)}
        path={`/applications/${id}/confirm-place`}
        said={(result) =>
          result.emailFailed
            ? {
                message: 'Place confirmed, but the email could not be sent. Send it again from the student’s page.',
                kind: 'warning',
              }
            : { message: `Place confirmed. ${firstName(doc('applicantName'))} has been emailed.` }
        }
      />
      <SaveFirst on={modified} />
    </Card>
  )
}

const EnquiryCard = ({ doc }: Props) => (
  <Card title="Reply">
    <p className="kv-mute">Opens your email with their address filled in.</p>
    <a
      className="kv-b1"
      href={`mailto:${encodeURIComponent(doc('email') || '')}?subject=${encodeURIComponent('Your message to Kenvision Techniks')}`}
    >
      Reply by email
    </a>
  </Card>
)

const IntakeCard = ({ id, doc, modified }: Props) => {
  const [copying, setCopying] = useState(false)
  const state = doc('state')
  const checks = openChecks({
    courses: doc('courses'),
    startsAt: doc('startsAt'),
    fee: doc('fee'),
    seatLimit: doc('seatLimit'),
  })
  const over = state === 'running' || state === 'ended'
  return (
    <React.Fragment>
      {over ? (
        <Card title={state === 'running' ? 'This class is running' : 'This class has ended'}>
          <p className="kv-mute">
            Applications are closed. Use the Class list tab for attendance and certificates.
          </p>
        </Card>
      ) : (
        <Card title={state === 'open' ? 'Open for applications' : 'Before you open it'}>
          <Checks items={checks} />
          <p className="kv-mute">
            It closes by itself after the last day to apply, or when it is full.
          </p>
          {state === 'open' ? (
            <Act
              label="Close applications"
              main
              off={modified}
              path={`/intakes/${id}/close`}
              said={() => ({ message: 'Applications are closed.' })}
            />
          ) : (
            <Act
              label="Open applications"
              main
              off={modified || !done(checks)}
              path={`/intakes/${id}/open`}
              said={() => ({ message: 'Open. People can apply on the website now.' })}
            />
          )}
          <SaveFirst on={modified} />
        </Card>
      )}
      <Card title="Running it again?">
        <p className="kv-mute">Copy everything except the dates and the students.</p>
        <button className="kv-b2" disabled={modified} onClick={() => setCopying(true)} type="button">
          Copy this intake
        </button>
        <SaveFirst on={modified && over} />
      </Card>
      {copying && id && (
        <CopyIntake
          dates={{
            startsAt: doc('startsAt'),
            endsAt: doc('endsAt'),
            registrationDeadline: doc('registrationDeadline'),
          }}
          id={id}
          name={doc('name') || 'this intake'}
          onClose={() => setCopying(false)}
        />
      )}
    </React.Fragment>
  )
}

const StudentCard = ({ id, doc, modified }: Props) => {
  const [asking, setAsking] = useState(false)
  const access = doc('access.portalAccess')
  const first = firstName(doc('fullName'))
  if (!doc('user'))
    return (
      <Card title="Student account">
        <p className="kv-mute">They get a sign-in when their place in a class is confirmed.</p>
        {id && (
          <Act
            label="Email them a sign-in"
            off={modified}
            path={`/students/${id}/invite`}
            said={(result) =>
              result.emailFailed
                ? { message: 'The email could not be sent. Try again later.', kind: 'warning' }
                : { message: `Email sent to ${first}.` }
            }
          />
        )}
      </Card>
    )
  return (
    <Card title="Student account">
      <p className="kv-mute">Suspending stops them opening the portal straight away.</p>
      <Act
        label="Resend password email"
        path={`/students/${id}/invite`}
        said={(result) =>
          result.emailFailed
            ? { message: 'The email could not be sent. Try again later.', kind: 'warning' }
            : { message: `Email sent to ${first}.` }
        }
      />
      {access === 'active' ? (
        <button className="kv-red" disabled={modified} onClick={() => setAsking(true)} type="button">
          Suspend portal access
        </button>
      ) : (
        <Act2
          body={{ portalAccess: 'active' }}
          label="Give portal access back"
          off={modified}
          path={`/students/${id}/access`}
          said={`${first} can open the portal again.`}
        />
      )}
      {asking && (
        <Ask
          danger
          onClose={() => setAsking(false)}
          onYes={async () => {
            await send(`/students/${id}/access`, { portalAccess: 'suspended' })
            reloadWith(`${first} can no longer open the portal.`)
          }}
          title={`Suspend ${doc('fullName')}’s portal access?`}
          yes="Suspend"
        >
          <p>They can’t open the portal until you give access back. Their records are kept.</p>
        </Ask>
      )}
    </Card>
  )
}
const Act2 = ({ label, path, body, said, off }: { label: string; path: string; body: unknown; said: string; off?: boolean }) => {
  const { busy, error, run } = useAction()
  return (
    <React.Fragment>
      <button
        className="kv-b2"
        disabled={busy || off}
        onClick={() =>
          void run(async () => {
            await send(path, body)
            reloadWith(said)
          })
        }
        type="button"
      >
        {label}
      </button>
      <Problem>{error}</Problem>
    </React.Fragment>
  )
}

const CertificateCard = ({ id, doc, modified }: Props) => (
  <Card title="Issue it">
    <Checks items={issueChecks({ student: doc('student'), course: doc('course') })} />
    <p className="kv-mute">Anyone can check the code at /verify on the website.</p>
    {id ? (
      <Act
        label="Email it to the student"
        main
        off={modified || doc('status') !== 'valid'}
        path={`/certificates/${id}/email`}
        said={(result) =>
          result.emailFailed
            ? { message: 'The email could not be sent. Try again later.', kind: 'warning' }
            : { message: `Certificate emailed to ${firstName(doc('studentName')) || 'the student'}.` }
        }
      />
    ) : (
      <p className="kv-field__help">Save it first, then email it to the student.</p>
    )}
    <SaveFirst on={Boolean(id) && modified} />
  </Card>
)

const AUDIENCE: Record<string, string> = {
  all: 'all students',
  intake: 'the students in one intake',
  course: 'the students on one course',
}
const AnnouncementCard = ({ id, doc, modified }: Props) => {
  const [asking, setAsking] = useState(false)
  if (doc('published')) return null
  return (
    <Card title="Send it">
      <p className="kv-mute">
        This is a draft. Students see it in their portal once you send it
        {doc('notifyByEmail') ? ', and get it by email' : ''}.
      </p>
      <button className="kv-b1" disabled={modified} onClick={() => setAsking(true)} type="button">
        Send announcement
      </button>
      <SaveFirst on={modified} />
      {asking && (
        <Ask
          onClose={() => setAsking(false)}
          onYes={async () => {
            await send(`/announcements/${id}/send`)
            reloadWith('Your announcement was sent.')
          }}
          title={`Send “${doc('title')}”?`}
          yes="Send"
        >
          <p>
            It goes to {AUDIENCE[doc('audience')] || 'all students'}
            {doc('notifyByEmail') ? ', in the portal and by email. Emails can’t be taken back.' : ', in the portal.'}
          </p>
        </Ask>
      )}
    </Card>
  )
}
const MAIN: Record<string, React.FC<Props>> = {
  payments: PaymentCard,
  applications: ApplicationCard,
  enquiries: EnquiryCard,
  intakes: IntakeCard,
  students: StudentCard,
  certificates: CertificateCard,
  announcements: AnnouncementCard,
}

type Entry = {
  id: number
  action: string
  who: string
  at: string
  details: { label: string; from?: string; to?: string }[]
}
/** LOG-5: "Fee: 40,000 to 42,000", or "Message changed" when the text is long. */
export const detail = ({ label, from, to }: Entry['details'][number]) =>
  from !== undefined && to !== undefined
    ? `${label}: ${from} to ${to}`
    : to !== undefined
      ? `${label}: ${to}`
      : `${label} changed`
const Changes = ({ collection, id, version }: { collection: string; id: number | string; version: unknown }) => {
  const [list, setList] = useState<Entry[] | null>(null)
  const [total, setTotal] = useState(0)
  const [error, setError] = useState('')
  const load = useCallback(
    (all = false) =>
      send(`/record-history/${collection}/${id}${all ? '?all=1' : ''}`, undefined, 'GET')
        .then((result) => {
          setList(result.changes)
          setTotal(result.total)
          setError('')
        })
        .catch((problem) => setError(problem.message)),
    [collection, id],
  )
  useEffect(() => void load(), [load, version])
  return (
    <Card title="Changes">
      <Problem>{error}</Problem>
      {!error && !list && <div aria-busy="true" aria-label="Loading" className="kv-loading" />}
      {list && !list.length && <p className="kv-mute">No changes recorded yet.</p>}
      {list && list.length > 0 && (
        <ul className="kv-changes">
          {list.map((entry) => (
            <li key={entry.id}>
              <strong>{entry.action}</strong>
              {entry.details.map((item, index) => (
                <span key={index}>{detail(item)}</span>
              ))}
              <span className="kv-mute">
                {entry.who} · {formatWhen(entry.at)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {list && total > list.length && list.length < 200 && (
        <button className="kv-link" onClick={() => void load(true)} type="button">
          See all {total}
        </button>
      )}
    </Card>
  )
}

const Bin = ({
  collection,
  id,
  name,
  archived,
  home,
}: {
  collection: string
  id: number | string
  name: string
  archived: boolean
  home: boolean
}) => {
  const [asking, setAsking] = useState(false)
  const router = useRouter()
  const { config } = useConfig()
  const back = `${config.routes.admin}/collections/${collection}`
  if (KEPT[collection])
    return (
      <Card>
        <p className="kv-mute">{KEPT[collection]}</p>
      </Card>
    )
  if (home)
    return (
      <Card>
        <p className="kv-mute">The Home page can’t be archived.</p>
      </Card>
    )
  const archive = ARCHIVE[collection]
  if (archive && archived)
    return (
      <Card title={`This ${archive.noun} is archived`}>
        <p className="kv-mute">Bring it back to use it again.</p>
        <Act
          label="Bring it back"
          path={`/${collection}/${id}/unarchive`}
          said={() => ({ message: 'It is back in the list.' })}
        />
      </Card>
    )
  if (archive)
    return (
      <Card>
        <p className="kv-mute">Finished with it? Archiving hides it and keeps the record.</p>
        <button className="kv-red kv-red--start" onClick={() => setAsking(true)} type="button">
          Archive this {archive.noun}
        </button>
        {asking && (
          <Ask
            onClose={() => setAsking(false)}
            onYes={async () => {
              await send(`/${collection}/${id}/archive`)
              reloadWith('Archived.')
            }}
            title={`Archive ${name}?`}
            yes="Archive"
          >
            <p>{archive.text}</p>
            <p>You can bring it back any time from the Archived filter.</p>
          </Ask>
        )}
      </Card>
    )
  const remove = DELETE[collection]
  if (!remove) return null
  return (
    <Card>
      <p className="kv-mute">Deleting is for good.</p>
      <button className="kv-red kv-red--start" onClick={() => setAsking(true)} type="button">
        Delete this {remove.noun}
      </button>
      {asking && (
        <Ask
          danger
          no="Keep it"
          onClose={() => setAsking(false)}
          onYes={async () => {
            await send(`/${collection}/${id}`, undefined, 'DELETE')
            setAsking(false)
            router.push(back)
            router.refresh()
          }}
          title={`Delete “${name}” for good?`}
          yes="Delete for good"
        >
          <p>{remove.text}</p>
          <p>This can’t be undone.</p>
        </Ask>
      )}
    </Card>
  )
}

/** Beside every record: its main action, its own changes, and archive or delete. */
export const Side = () => {
  const { id, collectionSlug = '', savedDocumentData } = useDocumentInfo()
  const [fields] = useAllFormFields()
  const modified = useFormModified()
  const depth = useEditDepth()
  const { user } = useAuth()
  if (depth > 1) return null
  const doc = (path: string) => fields[path]?.value
  const Main = MAIN[collectionSlug]
  // New payments and certificates show what they will need. Everything else has nothing to do yet.
  if (!id) return ['payments', 'certificates'].includes(collectionSlug) ? <Main doc={doc} modified={modified} user={user} /> : null
  const archived = Boolean(doc('archivedAt') ?? savedDocumentData?.archivedAt)
  const deletes = collectionSlug !== 'media' || isSuper(user) || !can(user, 'website')
  const name = String(
    ['applicantName', 'fullName', 'studentName', 'person', 'title', 'name', 'alt']
      .map((field) => doc(field))
      .find(Boolean) || 'this',
  )
  return (
    <React.Fragment>
      {Main && !archived && <Main doc={doc} id={id} modified={modified} user={user} />}
      <Changes collection={collectionSlug} id={id} version={savedDocumentData?.updatedAt} />
      {deletes && (
        <Bin
          archived={archived}
          collection={collectionSlug}
          home={collectionSlug === 'content-pages' && savedDocumentData?.slug === 'home'}
          id={id}
          name={name}
        />
      )}
    </React.Fragment>
  )
}
