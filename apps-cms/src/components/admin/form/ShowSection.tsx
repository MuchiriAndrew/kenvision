'use client'
import { useField } from '@payloadcms/ui'
import type { CheckboxFieldClientComponent } from 'payload'
import React from 'react'
import { Tick } from '../ui/kit'

/** Stored as `hidden`. Staff tick the opposite, which is easier to read. */
export const ShowSection: CheckboxFieldClientComponent = ({ path: given, readOnly }) => {
  const { path, setValue, value } = useField<boolean>({ potentiallyStalePath: given })
  return (
    <div className="field-type">
      <Tick
        checked={!value}
        disabled={readOnly}
        id={`field-${path.replace(/\./g, '__')}`}
        label="Show this section"
        onChange={(shown) => setValue(!shown)}
      />
    </div>
  )
}
