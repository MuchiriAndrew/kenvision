import type { ClientField, FormState } from 'payload'
import type { Mistake } from '../ui/kit'

export const idFor = (path: string) => `field-${path.replace(/\./g, '__')}`

/** The fields someone sees, without the rows, tabs and cards that only arrange them. */
const flat = (fields: ClientField[] = []): any[] =>
  fields.flatMap((field: any) => {
    if (field.type === 'tabs')
      return field.tabs.flatMap((tab: any) => (tab.name ? [tab] : flat(tab.fields)))
    return !field.name && field.fields ? flat(field.fields) : [field]
  })
const labelOf = (state: FormState, fields: ClientField[], path: string, blocks: any): string => {
  let list = flat(fields)
  let at = ''
  let label = ''
  for (const part of path.split('.')) {
    at = at ? `${at}.${part}` : part
    if (/^\d+$/.test(part)) {
      const type = state[`${at}.blockType`]?.value as string | undefined
      if (type) list = flat(blocks?.[type]?.fields)
      continue
    }
    const field = list.find((item) => item.name === part)
    if (!field) return label
    if (typeof field.label === 'string') label = field.label
    if (field.fields) list = flat(field.fields)
  }
  return label
}
/** The server fills these in when it saves, so there is nothing for staff to fix. */
const hidden = (fields: ClientField[], path: string) => {
  const field = flat(fields).find((item) => item.name === path.split('.')[0])
  return Boolean(field?.admin?.hidden || field?.hidden)
}
export const mistakesIn = (state: FormState, fields: ClientField[], blocks: any): Mistake[] =>
  Object.entries(state)
    .filter(
      ([path, field]) =>
        field.valid === false && field.passesCondition !== false && field.errorMessage && !hidden(fields, path),
    )
    .map(([path, field]) => ({
      id: path,
      label: labelOf(state, fields, path, blocks),
      message: field.errorMessage as string,
    }))

const tabOf = (fields: ClientField[], path: string) => {
  const tabs: any = fields.find((field) => field.type === 'tabs')
  return (tabs?.tabs || []).findIndex((tab: any) =>
    flat(tab.fields).some((field) => field.name === path.split('.')[0]),
  )
}
/** SAVE-2: opens the tab a field is on, and puts the cursor in it. */
export const goTo = (fields: ClientField[], path: string) => {
  const index = tabOf(fields, path)
  const button = document.querySelectorAll<HTMLButtonElement>(
    '.template-default__wrap .tabs-field__tab-button',
  )[index]
  if (button && !button.classList.contains('tabs-field__tab-button--active')) button.click()
  setTimeout(() => {
    const place = document.getElementById(idFor(path))
    if (!place) return
    const target = place.matches('input, textarea, button')
      ? place
      : place.querySelector<HTMLElement>('input, textarea, button, [contenteditable]')
    place.scrollIntoView({ block: 'center' })
    target?.focus({ preventScroll: true })
  }, 120)
}
