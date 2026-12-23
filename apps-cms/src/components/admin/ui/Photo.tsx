import React from 'react'
import { initialsOf } from '../frame/menu'

/** A person's photo, or their initials when they have none. */
export const Person = ({ name, email, photo, big }: { name?: string | null; email?: string | null; photo?: string; big?: boolean }) => (
  <span aria-hidden="true" className={big ? 'kv-person kv-person--big' : 'kv-person'}>
    {photo ? <img alt="" src={photo} /> : initialsOf(name, email)}
  </span>
)
