'use client'
import { Link, usePreferences, useTheme } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'
import { useFlash } from '../ui/kit'
import { Icon } from './Icon'
import {
  FRAME_PREFERENCE,
  isCurrent,
  type FramePreference,
  type ThemeChoice,
  type VisibleGroup,
} from './menu'

type Props = {
  adminRoute: string
  groups: VisibleGroup[]
  initials: string
  preference: FramePreference
  photo?: string
  siteURL: string
  unread: number
  userID: string
}

// The frame can mount again from a page Next.js kept in memory, which would bring back an old
// preference. What this person chose since the page loaded always wins.
let remembered: { userID: string; value: FramePreference } | null = null

const useFramePreference = (userID: string, initial: FramePreference) => {
  const { setPreference } = usePreferences()
  const read = () => (remembered?.userID === userID ? remembered.value : initial)
  const save = (change: FramePreference) => {
    remembered = { userID, value: { ...read(), ...change } }
    void setPreference(FRAME_PREFERENCE, remembered.value)
  }
  return { read, save }
}

export const FrameClient = ({
  adminRoute,
  groups,
  initials,
  preference,
  photo,
  siteURL,
  unread,
  userID,
}: Props) => {
  const pathname = usePathname()
  useFlash()
  const { read, save } = useFramePreference(userID, preference)
  const [closed, setClosed] = useState<string[]>(() =>
    typeof window === 'undefined' ? preference.closed || [] : read().closed || [],
  )
  const [open, setOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)

  useEffect(() => setOpen(false), [pathname])

  const toggleGroup = (id: string) => {
    const next = closed.includes(id) ? closed.filter((x) => x !== id) : [...closed, id]
    setClosed(next)
    save({ closed: next })
  }

  // Follow the saved theme, and save it again whenever it is changed here or on My profile.
  const { autoMode, setTheme, theme } = useTheme()
  const known = useRef<ThemeChoice | undefined>(undefined)
  const applying = useRef(false)
  useEffect(() => {
    known.current = read().theme
    if (!known.current) return
    applying.current = true
    // Payload takes 'auto' here and uses it on My profile, but its type leaves it out.
    setTheme(known.current as 'light' | 'dark')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userID])
  useEffect(() => {
    if (autoMode === undefined) return
    const now: ThemeChoice = autoMode ? 'auto' : theme
    if (applying.current) {
      // The saved theme takes one render to arrive. Do not save the old one over it.
      if (now === known.current) applying.current = false
      return
    }
    if (known.current === undefined) known.current = now
    if (known.current === now) return
    known.current = now
    save({ theme: now })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoMode, theme])

  const next = theme === 'dark' ? 'light' : 'dark'

  return (
    <React.Fragment>
      <aside
        className="kv-side"
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !open) return
          setOpen(false)
          menuButton.current?.focus()
        }}
      >
        <div className="kv-side__top">
          <Link
            aria-label="Kenvision, go to dashboard"
            className="kv-side__logo"
            href={adminRoute}
            prefetch={false}
          >
            <img className="kv-brand__light" src="/brand/logo.png" alt="" />
            <img className="kv-brand__dark" src="/brand/logo-white.png" alt="" />
          </Link>
          <button
            ref={menuButton}
            aria-controls="kv-menu"
            aria-expanded={open}
            className="kv-side__toggle"
            onClick={() => setOpen(!open)}
            type="button"
          >
            <Icon name="menu" size={20} />
            Menu
          </button>
        </div>
        <nav aria-label="Main" className="kv-menu" data-open={open} id="kv-menu">
          {groups.map((group) => {
            const isClosed = Boolean(group.label) && closed.includes(group.id)
            const holdsCurrent = group.items.some((x) => isCurrent(pathname, x.href, adminRoute))
            const waiting = group.items.reduce((sum, x) => sum + x.count, 0)
            return (
              <div className="kv-menu__group" key={group.id}>
                {group.label && (
                  <button
                    aria-controls={`kv-menu-${group.id}`}
                    aria-expanded={!isClosed}
                    className="kv-menu__heading"
                    data-current={isClosed && holdsCurrent}
                    onClick={() => toggleGroup(group.id)}
                    type="button"
                  >
                    <span>{group.label}</span>
                    {isClosed && waiting > 0 && <Waiting count={waiting} />}
                    <Icon name="chevron" size={18} />
                  </button>
                )}
                <div hidden={isClosed} id={`kv-menu-${group.id}`}>
                  {group.items.map((item) => (
                    <Link
                      aria-current={
                        isCurrent(pathname, item.href, adminRoute) ? 'page' : undefined
                      }
                      className="kv-menu__link"
                      href={item.href}
                      key={item.id}
                      onClick={() => setOpen(false)}
                      prefetch={false}
                    >
                      <Icon name={item.id} />
                      <span>{item.label}</span>
                      {item.count > 0 && <Waiting count={item.count} />}
                    </Link>
                  ))}
                </div>
              </div>
            )
          })}
          <Link className="kv-menu__link" href={`${adminRoute}/logout`} prefetch={false}>
            <Icon name="logout" />
            <span>Log out</span>
          </Link>
        </nav>
      </aside>
      <div className="kv-top">
        <a className="kv-top__site" href={siteURL}>
          View website
        </a>
        <Link
          aria-current={pathname === `${adminRoute}/notifications` ? 'page' : undefined}
          aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          className="kv-top__icon"
          href={`${adminRoute}/notifications`}
          prefetch={false}
        >
          <Icon name="bell" size={22} />
          {unread > 0 && (
            <span aria-hidden="true" className="kv-top__count">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </Link>
        <button
          aria-label={`Switch to ${next} mode`}
          className="kv-top__icon"
          onClick={() => setTheme(next)}
          type="button"
        >
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={22} />
        </button>
        <Link className="kv-top__profile" href={`${adminRoute}/account`} prefetch={false}>
          <span aria-hidden="true" className="kv-top__initials">
            {photo ? <img alt="" src={photo} /> : initials}
          </span>
          My profile
        </Link>
      </div>
    </React.Fragment>
  )
}

const Waiting = ({ count }: { count: number }) => (
  <span className="kv-chip kv-chip--wait">
    {count}
    <span className="sr-only"> waiting</span>
  </span>
)
