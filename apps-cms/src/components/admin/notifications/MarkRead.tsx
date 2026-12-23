'use client'
import { toast } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React from 'react'
import { send, useAction } from '../ui/kit'

export const MarkRead = ({ id, text }: { id?: number | string; text?: string }) => {
  const router = useRouter()
  const { busy, run } = useAction()
  return (
    <button
      aria-label={id ? `Mark as read: ${text}` : undefined}
      className={id ? 'kv-link' : 'kv-b1'}
      disabled={busy}
      onClick={() =>
        void run(async () => {
          await send('/notifications-read', id ? { id } : {}).catch((problem) => toast.error(problem.message))
          router.refresh()
        })
      }
      type="button"
    >
      {id ? 'Mark as read' : 'Mark all as read'}
    </button>
  )
}
