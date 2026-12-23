'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'
import { Icon } from '../frame/Icon'

/** Searches while someone types, a moment after the last letter. */
export const Search = ({ label }: { label: string }) => {
  const router = useRouter()
  const params = useSearchParams()
  const current = params.get('q') || ''
  const [text, setText] = useState(current)
  const asked = useRef(current)
  useEffect(() => {
    // The address changed without typing here, for example with the Back button.
    if (current !== asked.current) {
      asked.current = current
      setText(current)
    }
  }, [current])
  const go = (value: string) => {
    const q = value.trim()
    if (q === asked.current) return
    asked.current = q
    const next = new URLSearchParams(params.toString())
    next.delete('p')
    if (q) next.set('q', q)
    else next.delete('q')
    router.replace(`?${next.toString()}`, { scroll: false })
  }
  useEffect(() => {
    const timer = setTimeout(() => go(text), 300)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])
  return (
    <form
      className="kv-search"
      onSubmit={(event) => {
        event.preventDefault()
        go(text)
      }}
      role="search"
    >
      <Icon name="search" size={20} />
      <input
        aria-label={label}
        className="kv-in"
        onChange={(event) => setText(event.target.value)}
        placeholder={label}
        type="search"
        value={text}
      />
    </form>
  )
}
