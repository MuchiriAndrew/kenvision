'use client'
import { useAuth, useField } from '@payloadcms/ui'
import type { SelectFieldClientComponent } from 'payload'
import React from 'react'
import { isSuper } from '../../../access/roles'
import { CASH_MESSAGE } from '../../../lib/text'
import { Choices } from '../ui/kit'

type Extra = {
  /** Set by the server alone, so it is shown only while it is the current one. */
  fixed?: string[]
  superOnly?: string[]
  /** For text fields that only take a few values. */
  choices?: string[]
}
/** One button for each option, instead of a list that opens. */
export const Choice: SelectFieldClientComponent = (props) => {
  const { field, path: given, readOnly } = props
  const { fixed = [], superOnly = [], choices } = props as unknown as Extra
  const { disabled, errorMessage, path, setValue, showError, value } = useField<string | string[]>({
    potentiallyStalePath: given,
  })
  const { user } = useAuth()
  const many = field.hasMany
  const current = Array.isArray(value) ? value[0] : value
  const options = (choices || field.options || []).map((option) =>
    typeof option === 'string' ? { label: option, value: option } : option,
  )
  return (
    <div className="field-type kv-choice-field">
      <Choices
        error={showError ? errorMessage : undefined}
        help={typeof field.admin?.description === 'string' ? field.admin.description : undefined}
        id={`field-${path.replace(/\./g, '__')}`}
        label={typeof field.label === 'string' ? field.label : field.name}
        needed={field.required}
        onChange={(next) => {
          if (next !== current) setValue(many ? [next] : next)
        }}
        options={options
          .filter((option) => !fixed.includes(option.value) || option.value === current)
          .map((option) => {
            const kept = superOnly.includes(option.value) && !isSuper(user)
            return {
              value: option.value,
              label: String(option.label),
              disabled: Boolean(readOnly || disabled || (kept && option.value !== current)),
              why: kept ? CASH_MESSAGE : undefined,
            }
          })}
        value={current}
      />
    </div>
  )
}
