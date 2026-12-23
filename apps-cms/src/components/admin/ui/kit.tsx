'use client'
import { toast, useRouteTransition } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { tone } from '../../../lib/text'

export const NOT_SAVED = 'We couldn’t save this. Your changes are still here. Try again.'
const SIGNED_OUT = 'You are signed out. Sign in again in another tab, then try once more.'

/** Asks the server to do something. What it says when it refuses is written for staff. */
export const send = async (path: string, body?: unknown, method = 'POST'): Promise<any> => {
  let response: Response
  try {
    const form = typeof FormData !== 'undefined' && body instanceof FormData
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      ...(form ? {} : { headers: { 'content-type': 'application/json' } }),
      ...(method === 'GET' ? {} : { body: form ? (body as FormData) : JSON.stringify(body ?? {}) }),
    })
  } catch {
    throw new Error(NOT_SAVED)
  }
  const result = await response.json().catch(() => ({}))
  if (response.ok) return result
  if (response.status === 401) throw new Error(SIGNED_OUT)
  const [first] = result.errors || []
  throw Object.assign(
    new Error(result.error || first?.data?.errors?.[0]?.message || first?.message || NOT_SAVED),
    { fields: first?.data?.errors },
  )
}

/** Loads the page again so every part of it is current, and then says what happened. */
const FLASH = 'kenvision-flash'
export const reloadWith = (message: string, kind: 'success' | 'warning' = 'success') => {
  try {
    sessionStorage.setItem(FLASH, JSON.stringify({ message, kind }))
  } catch {
    /* the message is lost, the work is not */
  }
  window.location.reload()
}
export const useFlash = () =>
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(FLASH)
      if (!saved) return
      sessionStorage.removeItem(FLASH)
      const { message, kind } = JSON.parse(saved)
      // The place where messages show is not ready in the first moment of a page.
      setTimeout(() => {
        if (kind === 'warning') toast.warning(message, { duration: 12000 })
        else toast.success(message, { duration: 6000 })
      }, 300)
    } catch {
      /* nothing to say */
    }
  }, [])

export const useAction = () => {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async (work: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    try {
      await work()
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : NOT_SAVED)
      setBusy(false)
      return false
    }
    setBusy(false)
    return true
  }
  return { busy, error, run, setError }
}

export const Chip = ({ children, kind }: { children: React.ReactNode; kind?: string }) => (
  <span className={`kv-chip kv-chip--${kind || tone(String(children))}`}>{children}</span>
)

/** The browser's own dialog keeps the focus inside, closes on Escape and gives the focus back. */
export const Dialog = ({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
}) => {
  const box = useRef<HTMLDialogElement>(null)
  const heading = useId()
  useEffect(() => {
    const dialog = box.current
    const opener = document.activeElement as HTMLElement | null
    if (dialog && !dialog.open) {
      if (dialog.showModal) dialog.showModal()
      else dialog.setAttribute('open', '')
    }
    return () => {
      dialog?.close?.()
      opener?.focus?.()
    }
  }, [])
  // Outside the page's own form, so Enter in here never saves the record behind it.
  return createPortal(
    <dialog
      aria-labelledby={heading}
      aria-modal="true"
      className="kv-dialog"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      ref={box}
    >
      <h2 id={heading}>{title}</h2>
      {children}
    </dialog>,
    document.body,
  )
}
export const Problem = ({ children }: { children?: React.ReactNode }) =>
  children ? (
    <p className="kv-problem" role="alert">
      {children}
    </p>
  ) : null

/** A question before something that is hard to undo. */
export const Ask = ({
  title,
  children,
  yes,
  no = 'Cancel',
  danger,
  onYes,
  onClose,
}: {
  title: string
  children: React.ReactNode
  yes: string
  no?: string
  danger?: boolean
  onYes: () => Promise<unknown>
  onClose: () => void
}) => {
  const { busy, error, run } = useAction()
  return (
    <Dialog onClose={onClose} title={title}>
      {children}
      <Problem>{error}</Problem>
      <div className="kv-buttons">
        <button
          className={danger ? 'kv-b1 kv-b1--danger' : 'kv-b1'}
          disabled={busy}
          onClick={() => void run(onYes)}
          type="button"
        >
          {yes}
        </button>
        <button className="kv-b2" onClick={onClose} type="button">
          {no}
        </button>
      </div>
    </Dialog>
  )
}

/** SAVE-4: asks before a link takes someone away from changes they have not saved. */
export const useLeave = (
  modified: boolean,
  save: () => Promise<boolean>,
  /** Payload already warns about closing the tab on its own forms. */
  warnOnClose = true,
) => {
  const router = useRouter()
  const { startRouteTransition } = useRouteTransition()
  const [target, setTarget] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!modified) return
    const click = (event: MouseEvent) => {
      const link = (event.target as HTMLElement | null)?.closest?.('a')
      if (!link?.href || link.target === '_blank' || link.hasAttribute('download')) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
      const to = new URL(link.href)
      const here = window.location
      if (!/^https?:$/.test(to.protocol)) return
      if (to.origin === here.origin && to.pathname === here.pathname && to.search === here.search && to.hash) return
      event.preventDefault()
      event.stopPropagation()
      setTarget(link.href)
    }
    const close = (event: BeforeUnloadEvent) => event.preventDefault()
    // On the window, so it runs before Payload's own question.
    window.addEventListener('click', click, true)
    if (warnOnClose) window.addEventListener('beforeunload', close)
    return () => {
      window.removeEventListener('click', click, true)
      window.removeEventListener('beforeunload', close)
    }
  }, [modified, warnOnClose])
  const go = (href: string) => {
    setTarget(null)
    const to = new URL(href)
    if (to.origin !== window.location.origin) window.location.assign(href)
    else startRouteTransition(() => router.push(to.pathname + to.search + to.hash))
  }
  if (!target) return null
  return (
    <Dialog onClose={() => setTarget(null)} title="Save your changes first?">
      <p>You have changed something on this page and not saved it.</p>
      <div className="kv-buttons">
        <button
          className="kv-b1"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            const saved = await save()
            setBusy(false)
            if (saved) go(target)
            else setTarget(null)
          }}
          type="button"
        >
          Save and leave
        </button>
        <button className="kv-b2" onClick={() => go(target)} type="button">
          Leave without saving
        </button>
        <button className="kv-b2" onClick={() => setTarget(null)} type="button">
          Stay here
        </button>
      </div>
    </Dialog>
  )
}

export type Mistake = { id: string; label: string; message: string }
/** SAVE-2: what to fix, each with a link to its field. */
export const Mistakes = ({ items, onGo }: { items: Mistake[]; onGo: (id: string) => void }) =>
  items.length ? (
    <div className="kv-mistakes" role="alert">
      <strong>{`Fix ${items.length} ${items.length === 1 ? 'thing' : 'things'} before saving`}</strong>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <button onClick={() => onGo(item.id)} type="button">
              {item.label ? `${item.label}: ` : ''}
              {item.message}
            </button>
          </li>
        ))}
      </ul>
    </div>
  ) : null

type InputProps = {
  id?: string
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  help?: string
  needed?: boolean
  type?: string
  rows?: number
  autoComplete?: string
  code?: boolean
  readOnly?: boolean
  inputMode?: 'numeric'
}
export const TextInput = ({
  id: given,
  label,
  value,
  onChange,
  error,
  help,
  needed,
  rows,
  type = 'text',
  autoComplete,
  code,
  readOnly,
  inputMode,
}: InputProps) => {
  const made = useId()
  const id = given || made
  const shared = {
    id,
    value,
    readOnly,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': [error && `${id}-error`, help && `${id}-help`].filter(Boolean).join(' ') || undefined,
    className: code ? 'kv-in kv-in--code' : 'kv-in',
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value),
  }
  return (
    <div className="kv-field">
      <label htmlFor={id}>
        {label}
        {needed && ' *'}
      </label>
      {rows ? (
        <textarea {...shared} rows={rows} spellCheck={!code} />
      ) : (
        <input {...shared} autoComplete={autoComplete} inputMode={inputMode} type={type} />
      )}
      {error && (
        <p className="kv-field__error" id={`${id}-error`}>
          {error}
        </p>
      )}
      {help && (
        <p className="kv-field__help" id={`${id}-help`}>
          {help}
        </p>
      )}
    </div>
  )
}

export type Option = { value: string; label: string; disabled?: boolean; why?: string }
export const Choices = ({
  id,
  label,
  options,
  value,
  onChange,
  help,
  error,
  needed,
}: {
  id?: string
  label: string
  options: Option[]
  value?: string | null
  onChange: (value: string) => void
  help?: React.ReactNode
  error?: string
  needed?: boolean
}) => {
  const made = useId()
  const name = `${id || made}-label`
  return (
    <div className="kv-field">
      <span className="kv-field__label" id={name}>
        {label}
        {needed && ' *'}
      </span>
      <div aria-labelledby={name} className="kv-choices" id={id} role="group">
        {options.map((option) => (
          <button
            aria-pressed={option.value === value}
            className="kv-choice"
            disabled={option.disabled}
            key={option.value}
            onClick={() => onChange(option.value)}
            title={option.why}
            type="button"
          >
            {option.label}
          </button>
        ))}
      </div>
      {error && <p className="kv-field__error">{error}</p>}
      {help && <p className="kv-field__help">{help}</p>}
    </div>
  )
}

export const Tick = ({
  id,
  label,
  checked,
  onChange,
  disabled,
}: {
  id?: string
  label: React.ReactNode
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}) => (
  <label className="kv-tick">
    <input
      checked={checked}
      disabled={disabled}
      id={id}
      onChange={(event) => onChange(event.target.checked)}
      type="checkbox"
    />
    <span>{label}</span>
  </label>
)

export type TabItem = { id: string; label: string; chip?: string }
export const Tabs = ({
  items,
  current,
  onChange,
  label,
}: {
  items: TabItem[]
  current: string
  onChange: (id: string) => void
  label: string
}) => {
  const move = (event: React.KeyboardEvent, index: number) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const next = items[(index + step + items.length) % items.length]
    onChange(next.id)
    document.getElementById(`tab-${next.id}`)?.focus()
  }
  return (
    <div aria-label={label} className="kv-tabs" role="tablist">
      {items.map((item, index) => (
        <button
          aria-controls={`panel-${item.id}`}
          aria-selected={item.id === current}
          id={`tab-${item.id}`}
          key={item.id}
          onClick={() => onChange(item.id)}
          onKeyDown={(event) => move(event, index)}
          role="tab"
          tabIndex={item.id === current ? 0 : -1}
          type="button"
        >
          {item.label}
          {item.chip && <Chip kind="warn">{item.chip}</Chip>}
        </button>
      ))}
    </div>
  )
}
