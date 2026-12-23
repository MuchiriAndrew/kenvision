'use client'
import { useListDrawerContext } from '@payloadcms/ui'
import type React from 'react'

export const OnPage = ({ children, inDrawer }: { children: React.ReactNode; inDrawer: React.ReactNode }) =>
  useListDrawerContext()?.isInDrawer ? inDrawer : children
