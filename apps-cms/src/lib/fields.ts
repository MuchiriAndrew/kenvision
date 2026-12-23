import type { CollectionBeforeChangeHook, Field, FieldAccess, Validate } from 'payload'
import { can, isStaff, nobody, type Section } from '../access/roles'
import { linesOf } from './text'
import { EMAIL_MESSAGE, isWebLink, LINK_MESSAGE, validEmail } from './words'

export { EMAIL_MESSAGE, isWebLink, LINK_MESSAGE }

/** Messages for mistakes. The words are the design's own. */
export const numberMessage = (example = '40,000') => `Use numbers only, for example ${example}`

const blank = (value: unknown) =>
  value == null ||
  (typeof value === 'string' && !value.trim()) ||
  (Array.isArray(value) && !value.length)

/** SAVE-2: each field says what is missing in its own words. */
export const needed = (message: string): { validate: Validate<any, any, any, any> } => ({
  validate: (value: unknown) => !blank(value) || message,
})
export const email = (message?: string): { validate: Validate<any, any, any, any> } => ({
  validate: (value: unknown) =>
    blank(value) ? message || true : validEmail(String(value).trim()) || EMAIL_MESSAGE,
})
export const amount = (
  message?: string,
  { example, min = 0 }: { example?: string; min?: number } = {},
): { validate: Validate<any, any, any, any> } => ({
  validate: (value: unknown) =>
    blank(value)
      ? message || true
      : (typeof value === 'number' && Number.isFinite(value) && value >= min) ||
        numberMessage(example),
})
/** A rule that needs the rest of the record. It runs after the field's own check. */
export const also = (
  rule: (value: any, args: any) => string | true | Promise<string | true>,
  { validate }: { validate?: Validate<any, any, any, any> } = {},
): { validate: Validate<any, any, any, any> } => ({
  validate: async (value: any, args: any) => {
    const own = validate ? await validate(value, args) : true
    return own === true ? rule(value, args) : own
  },
})
export const link = { validate: (value: unknown) => blank(value) || isWebLink(value) || LINK_MESSAGE }

export const section = (...sections: Section[]): FieldAccess =>
  (({ req }: any) => can(req.user, ...sections)) as FieldAccess
export const staffField: FieldAccess = ({ req }) => isStaff(req.user)
/** Set by the server alone. Anything sent for it through the API is dropped. */
export const serverOnly = { create: nobody, update: nobody }

/** A card with a heading. It only groups fields on the screen, so nothing moves in the database. */
export const card = (label: string, fields: Field[], admin?: Record<string, unknown>): Field =>
  ({ type: 'group', label, fields, admin: { ...admin, className: 'kv-card-group' } }) as Field
export const row = (...fields: Field[]): Field => ({ type: 'row', fields })

export const choice = '/components/admin/form/Choice#Choice'
/** Shows 40,000 with its comma. */
export const amountField = '/components/admin/form/Amount#Amount'
/** SAVE-5: dates read 4 Jan 2027. */
export const day = {
  date: { pickerAppearance: 'dayOnly' as const, displayFormat: 'd MMM yyyy' },
  placeholder: '4 Jan 2027',
}

const oneLine = (value: unknown) => String(value ?? '').replace(/\s*\n\s*/g, ' ').trim()
const textOf = (rows: any, key: string) =>
  (rows || []).map((item: any) => oneLine(item[key])).join('\n')
/** A list stored as rows, written on the screen as one line of text for each. Use with `saveLines`. */
export const lines = (name: string, label: string, key: string, description?: string): Field => ({
  name: `${name}Text`,
  type: 'textarea',
  label,
  virtual: true,
  admin: { description, rows: 6 },
  hooks: { afterRead: [({ siblingData }) => textOf(siblingData?.[name], key)] },
})
export const saveLines =
  (name: string, key: string): CollectionBeforeChangeHook =>
  ({ data, originalDoc }) => {
    const text = data[`${name}Text`]
    const before: any[] = originalDoc?.[name] || []
    // Only a change to the text counts, so sending the rows themselves still works.
    if (typeof text === 'string' && text !== textOf(before, key))
      data[name] = linesOf(text).map(
        (line) => ({ [key]: before.find((item) => oneLine(item[key]) === line)?.[key] ?? line }),
      )
    return data
  }

/** The main action, the record's own changes, and archive or delete. */
export const sideColumn: Field = {
  name: 'side',
  type: 'ui',
  admin: {
    position: 'sidebar',
    components: { Field: '/components/admin/form/Side#Side' },
  },
}
