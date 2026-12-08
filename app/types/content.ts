export interface PayloadMedia {
  id: string
  url?: string | null
  alt?: string | null
  filename?: string | null
}

export interface ContentSection {
  id?: string
  blockType: 'text' | 'imageText' | 'cards' | 'callToAction'
  heading?: string | null
  body?: unknown
  image?: PayloadMedia | string | null
  imageSide?: 'left' | 'right'
  cards?: Array<{ title: string; body?: string | null; image?: PayloadMedia | string | null; url?: string | null }>
  label?: string | null
  url?: string | null
}

export interface ContentPage {
  id: string
  title: string
  slug: string
  renderMode?: 'prototype' | 'native'
  prototypeFile?: string | null
  copyOverrides?: Array<{ label: string; target: string; index: number; content: string }>
  summary?: string | null
  hero?: {
    eyebrow?: string | null
    heading?: string | null
    body?: string | null
    image?: PayloadMedia | string | null
    primaryLabel?: string | null
    primaryUrl?: string | null
    secondaryLabel?: string | null
    secondaryUrl?: string | null
  }
  homeContent?: {
    scheduleHeading?: string | null
    servicesHeading?: string | null
    servicesBody?: string | null
    services?: Array<{ label: string }>
    intakesEyebrow?: string | null
    intakesHeading?: string | null
    stepsHeading?: string | null
    steps?: Array<{ number: string; title: string; body?: string | null }>
    disciplinesEyebrow?: string | null
    disciplinesHeading?: string | null
    disciplinesBody?: string | null
    disciplines?: Array<{ title: string; body?: string | null }>
    trustEyebrow?: string | null
    trustHeading?: string | null
    trustBody?: string | null
    countries?: Array<{ name: string }>
    ctaHeading?: string | null
    ctaBody?: string | null
  }
  sections?: ContentSection[]
  seo?: { title?: string | null; description?: string | null }
}

export interface PayloadList<T> {
  docs: T[]
  totalDocs: number
}

export const mediaUrl = (media?: PayloadMedia | string | null) => {
  if (!media || typeof media === 'string') return ''
  const config = useRuntimeConfig()
  return media.url?.startsWith('http') ? media.url : `${config.public.payloadUrl}${media.url || ''}`
}
