'use client'
import { useField } from '@payloadcms/ui'
import React, { useEffect, useRef } from 'react'
import { send } from '../ui/kit'

/** Choosing the class fills in its fee and currency. An amount somebody typed is left alone. */
export const FillFee = () => {
  const intake = useField<number>({ path: 'intake' }).value
  const amount = useField<number>({ path: 'amount' })
  const currency = useField<string>({ path: 'currency' })
  const before = useRef(intake)
  const filled = useRef<number | null>(null)
  useEffect(() => {
    if (!intake || intake === before.current) return
    before.current = intake
    if (amount.value && amount.value !== filled.current) return
    let current = true
    send(`/intakes/${intake}?depth=0`, undefined, 'GET')
      .then((doc) => {
        if (!current || doc.fee == null) return
        filled.current = doc.fee
        amount.setValue(doc.fee)
        currency.setValue(doc.currency || 'KES')
      })
      .catch(() => undefined)
    return () => {
      current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intake])
  return <React.Fragment />
}
