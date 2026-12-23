'use client'
import { useField, useFormFields } from '@payloadcms/ui'
import type { NumberFieldClientComponent } from 'payload'
import React, { useState } from 'react'
import { TextInput } from '../ui/kit'

const written = (value: unknown) => (typeof value === 'number' ? value.toLocaleString('en-US') : String(value ?? ''))

/** Money and counts, shown as 40,000. The commas are only on the screen. */
export const Amount: NumberFieldClientComponent = ({ field, path: given, readOnly }) => {
  const { disabled, errorMessage, path, setValue, showError, value } = useField<number | string | null>({
    potentiallyStalePath: given,
  })
  const [typed, setTyped] = useState<string | null>(null)
  const needed = field.required || String(field.admin?.className || '').includes('kv-needed')
  return (
    <div className="field-type" onBlur={() => setTyped(null)}>
      <TextInput
        error={showError ? errorMessage : undefined}
        help={typeof field.admin?.description === 'string' ? field.admin.description : undefined}
        id={`field-${path.replace(/\./g, '__')}`}
        inputMode="numeric"
        label={typeof field.label === 'string' ? field.label : field.name}
        needed={needed}
        onChange={(next) => {
          setTyped(next)
          const plain = next.replace(/[,\s]/g, '')
          // Anything that is not a number goes to the server as it is, which says what to do.
          setValue(!plain ? null : Number.isFinite(Number(plain)) ? Number(plain) : next)
        }}
        readOnly={Boolean(readOnly || disabled)}
        value={typed ?? written(value)}
      />
    </div>
  )
}

/** Counted by the server, so there is nothing to type. */
export const PlacesTaken: NumberFieldClientComponent = ({ field, path }) => {
  const taken = useFormFields(([fields]) => fields[path]?.value as number | undefined)
  const limit = useFormFields(([fields]) => fields.seatLimit?.value as number | undefined)
  return (
    <div className="field-type kv-field">
      <span className="kv-field__label">{typeof field.label === 'string' ? field.label : field.name}</span>
      <p>
        {taken || 0}
        {limit ? ` of ${written(limit)}` : ''}
      </p>
    </div>
  )
}
