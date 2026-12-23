'use client'
import { useListDrawer } from '@payloadcms/ui'
import React, { useState } from 'react'
import { menuProblem, safeLink, type MenuConfiguration, type MenuItem } from '../../../lib/menu'
import { textToRich } from '../../../lib/richtext'
import { linesOf, plural } from '../../../lib/text'
import { EMAIL_MESSAGE, isWebLink, LINK_MESSAGE, validEmail } from '../../../lib/words'
import { Ask, Choices, Mistakes, Problem, reloadWith, send, Tabs, TextInput, Tick, useAction, useLeave, type Mistake } from '../ui/kit'
import { MenuEditor, rowProblem } from './MenuEditor'

type Pair = [string, string]
type Photo = { id: number | string; name: string; url?: string } | null
export type Values = {
  brandName: string
  address: string
  contactEmail: string
  phone: string
  trainingEmail: string
  trainingPhone: string
  logo: Photo
  logoLight: Photo
  menu: MenuConfiguration
  footerText: string
  copyrightText: string
  columns: { title: string; links: Pair[] }[]
  legal: Pair[]
  socialHandle: string
  barOn: boolean
  barText: string
  barLink: string
  mpesaType: string
  mpesaNumber: string
  mpesaName: string
  mpesaHint: string
  paymentHours: string
  instructions: string
  fromName: string
  fromEmail: string
  replyTo: string
  staffEmails: string
  applicationHours: string
  enquiryHours: string
  seoTitle: string
  seoText: string
  seoPhoto: Photo
  redirectFrom: string
  redirectTo: string
}
type Redirect = { id: number | string; from: string; to: string }
const TABS: [string, string][] = [
  ['details', 'Website details'],
  ['menu', 'Menu'],
  ['footer', 'Footer'],
  ['social', 'Social'],
  ['banner', 'Banner'],
  ['payments', 'Payments'],
  ['emails', 'Emails'],
  ['limits', 'Time limits'],
  ['search', 'Search'],
  ['redirects', 'Redirects'],
  ['code', 'Code'],
]
const SOCIAL = ['Facebook', 'Twitter', 'Instagram', 'YouTube', 'TikTok']
const PLACES = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth']
const LINE = 'Write each line as Name | /page'
const COLUMNS = ['Training', 'Company']

/** One "Name | /page" on each line. The website needs both parts. */
const writeLines = (rows: Pair[]) => rows.map(([name, to]) => `${name} | ${to}`).join('\n')
const readLines = (text: string): Pair[] =>
  linesOf(text).map((line) => {
    const cut = line.lastIndexOf('|')
    return cut < 0 ? [line, ''] : [line.slice(0, cut).trim(), line.slice(cut + 1).trim()]
  })
const linesProblem = (text: string) => (readLines(text).every(([name, to]) => name && to && to !== '#' && safeLink(to)) ? '' : LINE)

const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="kv-card">
    <h2>{title}</h2>
    {children}
  </section>
)
const PhotoField = ({ label, value, onChange }: { label: string; value: Photo; onChange: (photo: Photo) => void }) => {
  const [Drawer, , { closeDrawer, openDrawer }] = useListDrawer({ collectionSlugs: ['media'], uploads: true })
  return (
    <div className="kv-field">
      <span className="kv-field__label">{label}</span>
      <div className="kv-photo-field">
        {value?.url && <img alt="" src={value.url} />}
        <span>{value ? value.name : 'No photo yet'}</span>
        <button aria-label={`${value ? 'Replace' : 'Choose'}: ${label}`} className="kv-b2" onClick={openDrawer} type="button">
          {value ? 'Replace' : 'Choose a photo'}
        </button>
        {value && (
          <button aria-label={`Remove: ${label}`} className="kv-red" onClick={() => onChange(null)} type="button">
            Remove
          </button>
        )}
      </div>
      <Drawer
        onSelect={({ doc, docID }: any) => {
          onChange({ id: docID, name: doc?.filename || doc?.alt || 'Photo', url: doc?.sizes?.thumb?.url || doc?.url })
          closeDrawer()
        }}
      />
    </div>
  )
}

export const SettingsForm = ({ saved, redirects, files, site, start }: { saved: Values; redirects: Redirect[]; files: number; site: string; start: string }) => {
  const [tab, setTab] = useState(TABS.some(([id]) => id === start) ? start : 'details')
  const [now, setNow] = useState(saved)
  const [code, setCode] = useState<string | null>(null)
  // What someone is typing in a list, before it is turned into links.
  const [typed, setTyped] = useState<Record<string, string>>({})
  const [tried, setTried] = useState(false)
  const [removing, setRemoving] = useState<Redirect | null>(null)
  const { busy, error, run } = useAction()

  const set = (change: Partial<Values>) => setNow((before) => ({ ...before, ...change }))
  const setMenu = (change: Partial<MenuConfiguration>) => {
    setNow((before) => ({ ...before, menu: { ...before.menu, ...change } }))
    setCode(null)
  }
  const changed = (Object.keys(saved) as (keyof Values)[]).filter(
    (key) => JSON.stringify(now[key]) !== JSON.stringify(saved[key]),
  )
  const codeProblem = (() => {
    if (code === null) return ''
    try {
      return menuProblem(JSON.parse(code)) || ''
    } catch {
      return 'This is not finished. Check for a missing comma, quote or bracket.'
    }
  })()
  const modified = changed.length > 0 || Boolean(codeProblem)

  // Each check names its field, the tab it is on, and what to say.
  const found: (Mistake & { tab: string })[] = []
  const check = (at: string, id: string, label: string, message: string | false) => {
    if (message) found.push({ tab: at, id, label, message })
  }
  const needed = (value: string, message: string) => !value.trim() && message
  const email = (value: string, message = '') =>
    !value.trim() ? message : !validEmail(value.trim()) && EMAIL_MESSAGE
  const web = (value?: string) => Boolean(value) && !isWebLink(value) && LINK_MESSAGE
  const page = (value?: string) => Boolean(value) && !safeLink(value) && 'Start the link with / or https://'
  const hours = (value: string) =>
    !value.trim() ? 'Enter the number of hours' : !(Number(value) >= 1) && 'Use numbers only, for example 24'
  const { menu } = now
  const social = (name: string) => menu.top?.social?.find((pair) => pair[0].toLowerCase() === name.toLowerCase())?.[1] || ''
  check('details', 'brandName', 'Business name', needed(now.brandName, 'Add the business name'))
  check('details', 'map', 'Google Maps link', web(menu.top?.map))
  check('details', 'contactEmail', 'Main email', email(now.contactEmail, 'Add the main email'))
  check('details', 'phone', 'Main phone', needed(now.phone, 'Add the main phone number'))
  check('details', 'trainingEmail', 'Training email', email(now.trainingEmail))
  const walk = (items: MenuItem[], path: string) =>
    items.forEach((item, index) => {
      check('menu', `${path}-${index}`, item.label || 'Menu item', rowProblem(item))
      walk(item.children || [], `${path}-${index}`)
    })
  walk(menu.nav || [], 'menu')
  check('menu', 'ctaHref', 'Opens page', page(menu.cta?.href))
  const training = (menu.nav || []).findIndex((item) => item.foot?.length)
  const foot = training < 0 ? [] : menu.nav![training].foot!
  foot.forEach((item, index) => {
    check('menu', `foot-${index}`, `${PLACES[index] || 'Next'} link`, !item.label.trim() && 'Write a name')
    check('menu', `foot-${index}-href`, 'Opens page', !item.href ? 'Choose the page it opens' : page(item.href))
  })
  const columns = [
    ...now.columns,
    ...COLUMNS.filter((title) => !now.columns.some((column) => column.title === title)).map((title) => ({ title, links: [] as Pair[] })),
  ]
  const lists: { id: string; label: string; rows: Pair[]; save: (rows: Pair[]) => void }[] = [
    ...columns.map((column, index) => ({
      id: `column-${index}`,
      label: column.title || 'Links',
      rows: column.links,
      save: (links: Pair[]) => set({ columns: columns.map((x, i) => (i === index ? { ...x, links } : x)).filter((x) => x.links.length || now.columns.some((y) => y.title === x.title)) }),
    })),
    {
      id: 'explore',
      label: 'Explore Kenvision',
      rows: (menu.footer || []).map((item) => [item.label, item.url] as Pair),
      save: (rows) => setMenu({ footer: rows.map(([label, url]) => ({ label, url })) }),
    },
    { id: 'legal', label: 'Legal', rows: now.legal, save: (legal) => set({ legal }) },
    { id: 'videos', label: 'Training videos', rows: menu.videos || [], save: (videos) => setMenu({ videos }) },
    { id: 'products', label: 'Featured courses', rows: menu.products || [], save: (products) => setMenu({ products }) },
  ]
  for (const list of lists) check('footer', list.id, list.label, linesProblem(typed[list.id] ?? writeLines(list.rows)))
  for (const name of SOCIAL) check('social', `social-${name}`, name, web(social(name)))
  check('banner', 'barText', 'Announcement text', now.barOn && needed(now.barText, 'Write the announcement'))
  check('banner', 'barLink', 'Opens page', page(now.barLink))
  check('payments', 'paymentHours', 'Hours to confirm a payment', hours(now.paymentHours))
  check('emails', 'fromEmail', 'Sender email', email(now.fromEmail))
  check('emails', 'replyTo', 'Replies go to', email(now.replyTo))
  const staffEmails = now.staffEmails.split(/[,\s]+/).filter(Boolean)
  check('emails', 'staffEmails', 'Send notifications to', !staffEmails.every(validEmail) && EMAIL_MESSAGE)
  check('limits', 'applicationHours', 'New applications', hours(now.applicationHours))
  check('limits', 'enquiryHours', 'New enquiries', hours(now.enquiryHours))
  if (now.redirectFrom.trim() || now.redirectTo.trim()) {
    const from = now.redirectFrom.trim()
    check(
      'redirects',
      'redirectFrom',
      'Old address',
      !/^\/[^\s/]/.test(from)
        ? 'Start the old address with /, for example /old-page'
        : redirects.some((item) => item.from === from) && 'This address already has a redirect',
    )
    check('redirects', 'redirectTo', 'New page', !now.redirectTo.trim() || now.redirectTo.trim() === from ? 'Choose the page it opens' : page(now.redirectTo.trim()))
  }
  check('code', 'code', 'Code', codeProblem)
  // A setting that was already wrong before anyone touched it must not stop other work.
  const touched = found.filter((item) => !startedWrong(item, saved, changed, typed, code))
  const wrong = (id: string) => (tried ? touched.find((item) => item.id === id)?.message : undefined)

  const go = (id: string) => {
    const item = found.find((mistake) => mistake.id === id)
    if (item) setTab(item.tab)
    setTimeout(() => document.getElementById(id)?.focus(), 0)
  }
  const save = async (leaving = false) => {
    setTried(true)
    if (touched.length) {
      go(touched[0].id)
      return false
    }
    return run(async () => {
      const has = (...keys: (keyof Values)[]) => keys.some((key) => changed.includes(key))
      const data: any = {}
      for (const key of ['brandName', 'address', 'contactEmail', 'phone', 'trainingEmail', 'trainingPhone', 'footerText', 'copyrightText', 'socialHandle'] as const)
        if (has(key)) data[key] = now[key].trim() || null
      if (has('logo')) data.logo = now.logo?.id ?? null
      if (has('logoLight')) data.logoLight = now.logoLight?.id ?? null
      if (has('menu')) data.menuConfiguration = now.menu
      const rows = (list: Pair[]) => list.map(([label, url]) => ({ label, url }))
      if (has('columns')) data.footerColumns = now.columns.map((column) => ({ title: column.title, links: rows(column.links) }))
      if (has('legal')) data.legalLinks = rows(now.legal)
      if (has('barOn', 'barText', 'barLink')) data.announcementBar = { enabled: now.barOn, text: now.barText.trim(), link: now.barLink.trim() }
      if (has('mpesaType', 'mpesaNumber', 'mpesaName', 'mpesaHint', 'paymentHours', 'instructions'))
        data.paymentInstructions = {
          mpesaType: now.mpesaType,
          mpesaNumber: now.mpesaNumber.trim(),
          mpesaAccountName: now.mpesaName.trim(),
          accountReferenceHint: now.mpesaHint.trim(),
          confirmationWindowHours: Number(now.paymentHours),
          // Only when it was changed here, so formatting made elsewhere is kept.
          ...(has('instructions') ? { instructionsRichText: textToRich(now.instructions) } : {}),
        }
      if (has('fromName', 'fromEmail', 'replyTo', 'staffEmails'))
        data.emailSettings = {
          fromName: now.fromName.trim(),
          fromEmail: now.fromEmail.trim() || null,
          replyTo: now.replyTo.trim() || null,
          staffNotificationEmails: staffEmails.map((address) => ({ email: address })),
        }
      if (has('applicationHours', 'enquiryHours'))
        data.timeLimits = { applicationHours: Number(now.applicationHours), enquiryHours: Number(now.enquiryHours) }
      if (has('seoTitle', 'seoText', 'seoPhoto'))
        data.defaultSeo = { title: now.seoTitle.trim(), description: now.seoText.trim(), shareImage: now.seoPhoto?.id ?? null }
      if (Object.keys(data).length) await send('/globals/site-settings?depth=0', data)
      if (now.redirectFrom.trim())
        await send('/redirects?depth=0', { from: now.redirectFrom.trim(), to: { type: 'custom', url: now.redirectTo.trim() } })
      if (!leaving) {
        const address = new URL(window.location.href)
        address.searchParams.set('tab', tab)
        window.history.replaceState(null, '', address)
        reloadWith('Your changes are saved.')
      }
    })
  }
  const leave = useLeave(modified && !busy, () => save(true))
  const text = (name: { [K in keyof Values]: Values[K] extends string ? K : never }[keyof Values], label: string, more: Partial<React.ComponentProps<typeof TextInput>> = {}) => (
    <TextInput error={wrong(name)} id={name} label={label} onChange={(value) => set({ [name]: value })} value={now[name] as string} {...more} />
  )
  const list = (id: string) => {
    const item = lists.find((x) => x.id === id)!
    return (
      <TextInput
        error={wrong(id)}
        id={id}
        key={id}
        label={item.label}
        onChange={(value) => {
          setTyped({ ...typed, [id]: value })
          item.save(readLines(value))
        }}
        rows={6}
        value={typed[id] ?? writeLines(item.rows)}
      />
    )
  }
  const setFoot = (index: number, change: Partial<MenuItem>) =>
    setMenu({
      nav: menu.nav!.map((item, i) =>
        i === training ? { ...item, foot: foot.map((x, n) => (n === index ? { ...x, ...change } : x)) } : item,
      ),
    })
  const toConfirm = [now.mpesaNumber, now.mpesaName].some((value) => !value.trim() || /to confirm/i.test(value))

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
          <h1>Website settings</h1>
          <p>Changes here apply to the whole Kenvision website.</p>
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
      <Tabs
        current={tab}
        items={TABS.map(([id, label]) => ({ id, label, chip: id === 'payments' && toConfirm ? 'To do' : undefined }))}
        label="Website settings"
        onChange={setTab}
      />
      {tried && <Mistakes items={touched} onGo={go} />}
      <Problem>{error}</Problem>
      <div aria-labelledby={`tab-${tab}`} className="kv-panel" id={`panel-${tab}`} role="tabpanel">
        {tab === 'details' && (
          <React.Fragment>
            <Card title="Business">
              <div className="kv-grid">
                {text('brandName', 'Business name', { needed: true })}
                <TextInput error={wrong('map')} id="map" label="Google Maps link" onChange={(map) => setMenu({ top: { ...menu.top, map } })} value={menu.top?.map || ''} />
                {text('address', 'Address')}
              </div>
            </Card>
            <Card title="Contacts">
              <div className="kv-grid">
                {text('contactEmail', 'Main email', { needed: true, type: 'email' })}
                {text('phone', 'Main phone', { needed: true, type: 'tel' })}
                {text('trainingEmail', 'Training email', { type: 'email' })}
                {text('trainingPhone', 'Training phone', { type: 'tel' })}
              </div>
            </Card>
            <Card title="Logo">
              <div className="kv-grid">
                <PhotoField label="Logo" onChange={(logo) => set({ logo })} value={now.logo} />
                <PhotoField label="Logo on dark backgrounds" onChange={(logoLight) => set({ logoLight })} value={now.logoLight} />
              </div>
            </Card>
          </React.Fragment>
        )}
        {tab === 'menu' && (
          <React.Fragment>
            <MenuEditor items={menu.nav || []} onChange={(nav) => setMenu({ nav })} tried={tried} />
            <Card title="Menu button">
              <div className="kv-grid kv-grid--two">
                <TextInput label="Button text" onChange={(label) => setMenu({ cta: { ...menu.cta, label } })} value={menu.cta?.label || ''} />
                <TextInput error={wrong('ctaHref')} id="ctaHref" label="Opens page" onChange={(href) => setMenu({ cta: { ...menu.cta, href } })} value={menu.cta?.href || ''} />
              </div>
            </Card>
            {foot.length > 0 && (
              <Card title="Links at the bottom of the training menu">
                <div className="kv-grid kv-grid--two">
                  {foot.map((item, index) => (
                    <React.Fragment key={index}>
                      <TextInput error={wrong(`foot-${index}`)} id={`foot-${index}`} label={`${PLACES[index] || 'Next'} link`} onChange={(label) => setFoot(index, { label })} value={item.label} />
                      <TextInput error={wrong(`foot-${index}-href`)} id={`foot-${index}-href`} label="Opens page" onChange={(href) => setFoot(index, { href })} value={item.href} />
                    </React.Fragment>
                  ))}
                </div>
              </Card>
            )}
          </React.Fragment>
        )}
        {tab === 'footer' && (
          <React.Fragment>
            <Card title="Footer text">
              {text('footerText', 'Short description', { rows: 3 })}
              {text('copyrightText', 'Copyright line')}
            </Card>
            <Card title="Links, one per line">
              <p className="kv-mute">{LINE}, for example Contact us | /contact</p>
              <div className="kv-grid kv-grid--two">
                {columns.map((_, index) => list(`column-${index}`))}
                {list('explore')}
                {list('legal')}
              </div>
            </Card>
            <Card title="Videos and courses, one per line">
              <div className="kv-grid kv-grid--two">
                {list('videos')}
                {list('products')}
              </div>
            </Card>
          </React.Fragment>
        )}
        {tab === 'social' && (
          <Card title="Accounts">
            <div className="kv-grid">
              {text('socialHandle', 'Handle shown on the site')}
              {SOCIAL.map((name) => (
                <TextInput
                  error={wrong(`social-${name}`)}
                  id={`social-${name}`}
                  key={name}
                  label={name}
                  onChange={(value) => {
                    const before = menu.top?.social || []
                    const is = (pair: Pair) => pair[0].toLowerCase() === name.toLowerCase()
                    const next = before.some(is) ? before.map((pair) => (is(pair) ? ([pair[0], value] as Pair) : pair)) : [...before, [name, value] as Pair]
                    setMenu({ top: { ...menu.top, social: next.filter((pair) => pair[1]) } })
                  }}
                  value={social(name)}
                />
              ))}
            </div>
          </Card>
        )}
        {tab === 'banner' && (
          <Card title="Bar above the menu">
            <Tick checked={now.barOn} id="barOn" label="Show it on the website" onChange={(barOn) => set({ barOn })} />
            {text('barText', 'Announcement text')}
            {text('barLink', 'Opens page', { help: 'Optional' })}
          </Card>
        )}
        {tab === 'payments' && (
          <React.Fragment>
            {toConfirm && (
              <p className="kv-notice">
                The M-Pesa number or account name still says TO CONFIRM. Add the real details before the site goes live.
              </p>
            )}
            <Card title="M-Pesa">
              <Choices
                label="Payment type"
                onChange={(mpesaType) => set({ mpesaType })}
                options={[
                  { value: 'phone', label: 'Phone' },
                  { value: 'till', label: 'Till' },
                  { value: 'paybill', label: 'Paybill' },
                ]}
                value={now.mpesaType}
              />
              <div className="kv-grid">
                {text('mpesaNumber', 'M-Pesa number')}
                {text('mpesaName', 'Account name')}
                {text('mpesaHint', 'What to enter as the reference')}
                {text('paymentHours', 'Hours to confirm a payment', { needed: true })}
              </div>
              {text('instructions', 'Extra instructions', { rows: 4, help: 'Optional. Shown under the M-Pesa details.' })}
            </Card>
          </React.Fragment>
        )}
        {tab === 'emails' && (
          <React.Fragment>
            <Card title="Emails to students">
              <div className="kv-grid">
                {text('fromName', 'Sender name')}
                {text('fromEmail', 'Sender email', { type: 'email' })}
                {text('replyTo', 'Replies go to', { type: 'email' })}
              </div>
            </Card>
            <Card title="Emails to staff">{text('staffEmails', 'Send notifications to', { help: 'Separate several addresses with commas.' })}</Card>
          </React.Fragment>
        )}
        {tab === 'limits' && (
          <Card title="Hours before something is late">
            <div className="kv-grid">
              {text('applicationHours', 'New applications', { needed: true })}
              {text('enquiryHours', 'New enquiries', { needed: true, help: 'The limit for payments is in the Payments tab.' })}
            </div>
          </Card>
        )}
        {tab === 'search' && (
          <React.Fragment>
            <Card title="Used when a page has no text of its own">
              {text('seoTitle', 'Title')}
              {text('seoText', 'Description', { rows: 3 })}
              <PhotoField label="Photo when shared" onChange={(seoPhoto) => set({ seoPhoto })} value={now.seoPhoto} />
            </Card>
            <Card title="Preview in search results">
              <div className="kv-preview">
                <span className="kv-mute">{site}</span>
                <strong>{now.seoTitle || now.brandName}</strong>
                <span>{now.seoText}</span>
              </div>
            </Card>
          </React.Fragment>
        )}
        {tab === 'redirects' && (
          <React.Fragment>
            <Card title="Send an old address to a new page">
              <div className="kv-grid kv-grid--two">
                {text('redirectFrom', 'Old address', { help: 'For example, /old-page' })}
                {text('redirectTo', 'New page')}
              </div>
            </Card>
            <Card title="Already set up">
              <dl className="kv-facts">
                <div>
                  <dt>Page redirects</dt>
                  <dd>{redirects.length ? redirects.length : 'None yet'}</dd>
                </div>
                <div>
                  <dt>Files from the old website</dt>
                  <dd>{plural(files, 'old link')} kept working automatically</dd>
                </div>
              </dl>
              {redirects.length > 0 && (
                <ul className="kv-rows">
                  {redirects.map((item) => (
                    <li key={item.id}>
                      <span className="kv-long">
                        <strong>{item.from}</strong> opens {item.to}
                      </span>
                      <button aria-label={`Remove the redirect from ${item.from}`} className="kv-red" onClick={() => setRemoving(item)} type="button">
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </React.Fragment>
        )}
        {tab === 'code' && (
          <React.Fragment>
            <p className="kv-notice">
              Super admin only. Use the Menu, Footer and Social tabs for everyday changes. A mistake here can break the website menu.
            </p>
            <Card title="Menu code">
              <TextInput
                code
                error={codeProblem || undefined}
                id="code"
                label="Code"
                onChange={(value) => {
                  setCode(value)
                  try {
                    const next = JSON.parse(value)
                    if (menuProblem(next)) return
                    set({ menu: next })
                    setTyped({})
                  } catch {
                    /* said below the field */
                  }
                }}
                rows={24}
                value={code ?? JSON.stringify(menu, null, 2)}
              />
            </Card>
          </React.Fragment>
        )}
      </div>
      {removing && (
        <Ask
          danger
          no="Keep it"
          onClose={() => setRemoving(null)}
          onYes={async () => {
            await send(`/redirects/${removing.id}`, undefined, 'DELETE')
            reloadWith('The redirect was removed.')
          }}
          title={`Remove the redirect from ${removing.from}?`}
          yes="Remove"
        >
          <p>Visitors who open the old address will see a “page not found” message.</p>
        </Ask>
      )}
      {leave}
    </form>
  )
}

/** True for a mistake in a part of the settings that this person has not changed. */
const startedWrong = (item: Mistake & { tab: string }, saved: Values, changed: (keyof Values)[], typed: Record<string, string>, code: string | null) => {
  if (item.id === 'code') return code === null
  if (item.id === 'barText') return !changed.includes('barText') && !changed.includes('barOn')
  if (item.tab === 'redirects') return false
  if (item.id in saved) return !changed.includes(item.id as keyof Values)
  if (item.tab === 'footer') return !(item.id in typed)
  return !changed.includes('menu')
}
