'use client'
import React, { useState } from 'react'
import { safeLink, type MenuItem } from '../../../lib/menu'
import { plural } from '../../../lib/text'
import { Icon } from '../frame/Icon'

/** What is wrong with one row, said beside it. */
export const rowProblem = (item: MenuItem) =>
  !item.label.trim() ? 'Write a name' : safeLink(item.href ?? '') ? '' : 'Start the link with / or https://'
/** The website draws an item with nothing under it as a plain link. */
const kindFor = (item: MenuItem): MenuItem =>
  item.kind === 'mega' && item.children?.length
    ? item
    : item.kind
      ? { ...item, kind: item.children?.length ? (item.kind === 'link' ? 'list' : item.kind) : 'link' }
      : item

type Props = { items: MenuItem[]; onChange: (items: MenuItem[]) => void; level?: number; path?: string; tried: boolean }
export const MenuEditor = ({ items, onChange, level = 1, path = 'menu', tried }: Props) => {
  const [open, setOpen] = useState<number | null>(null)
  const set = (index: number, change: Partial<MenuItem>) =>
    onChange(items.map((item, i) => (i === index ? kindFor({ ...item, ...change }) : item)))
  const move = (from: number, to: number) => {
    const next = [...items]
    next.splice(to, 0, next.splice(from, 1)[0])
    onChange(next)
    setOpen(open === from ? to : open === to ? from : open)
  }
  return (
    <div className="kv-menu-edit" data-level={level}>
      {items.map((item, index) => {
        const id = `${path}-${index}`
        const problem = tried ? rowProblem(item) : ''
        const name = item.label || 'this item'
        const under = item.children || []
        return (
          <div className="kv-menu-edit__item" key={index}>
            <div className="kv-menu-edit__row">
              <input
                aria-invalid={problem ? true : undefined}
                aria-label="Name"
                className="kv-in"
                id={id}
                onChange={(event) => set(index, { label: event.target.value })}
                placeholder="Name"
                value={item.label}
              />
              <input
                aria-invalid={problem ? true : undefined}
                aria-label={`Page that ${name} opens`}
                className="kv-in kv-menu-edit__link"
                onChange={(event) => set(index, { href: event.target.value })}
                placeholder="/page"
                value={item.href ?? ''}
              />
              {level < 3 && (
                <button
                  aria-expanded={open === index}
                  aria-label={`${plural(under.length, 'sub-item')} under ${name}`}
                  className="kv-b2"
                  onClick={() => setOpen(open === index ? null : index)}
                  type="button"
                >
                  {plural(under.length, 'sub-item')}
                </button>
              )}
              <button aria-label={`Move ${name} up`} className="kv-b2 kv-square" disabled={!index} onClick={() => move(index, index - 1)} type="button">
                <Icon name="up" size={18} />
              </button>
              <button
                aria-label={`Move ${name} down`}
                className="kv-b2 kv-square"
                disabled={index === items.length - 1}
                onClick={() => move(index, index + 1)}
                type="button"
              >
                <Icon name="chevron" size={18} />
              </button>
              <button
                aria-label={`Remove ${name}`}
                className="kv-red"
                onClick={() => {
                  setOpen(null)
                  onChange(items.filter((_, i) => i !== index))
                }}
                type="button"
              >
                Remove
              </button>
            </div>
            {problem && <p className="kv-field__error">{problem}</p>}
            {open === index && level < 3 && (
              <MenuEditor
                items={under}
                level={level + 1}
                onChange={(children) => set(index, { children })}
                path={id}
                tried={tried}
              />
            )}
          </div>
        )
      })}
      <button
        className="kv-b2"
        onClick={() => onChange([...items, { label: '', href: '', ...(level === 1 ? { kind: 'link' } : {}), children: [] }])}
        type="button"
      >
        {level === 1 ? 'Add menu item' : 'Add sub-item'}
      </button>
    </div>
  )
}
