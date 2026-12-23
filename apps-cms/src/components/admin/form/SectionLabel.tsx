'use client'
import { useConfig, useForm, useFormFields, useRowLabel } from '@payloadcms/ui'
import React from 'react'
import { Icon } from '../frame/Icon'

/** The name of a page section, with buttons that move it up or down. */
export const SectionLabel = () => {
  const { data, path, rowNumber = 0 } = useRowLabel<{ blockType?: string }>()
  const { config } = useConfig()
  const { moveFieldRow } = useForm()
  const list = path.split('.').slice(0, -1).join('.')
  const count = useFormFields(([fields]) => fields[list]?.rows?.length || 0)
  const label = (config.blocksMap as Record<string, any>)?.[data?.blockType as string]?.labels?.singular
  const name = typeof label === 'string' ? label : NAMES[data?.blockType || ''] || 'Section'
  const move = (event: React.MouseEvent, to: number) => {
    event.stopPropagation()
    moveFieldRow({ moveFromIndex: rowNumber, moveToIndex: to, path: list })
  }
  return (
    <span className="kv-section-label">
      <span>{name}</span>
      <span className="kv-section-label__move">
        <button
          aria-label={`Move ${name} up`}
          className="kv-b2 kv-square"
          disabled={rowNumber === 0}
          onClick={(event) => move(event, rowNumber - 1)}
          type="button"
        >
          <Icon name="up" size={18} />
        </button>
        <button
          aria-label={`Move ${name} down`}
          className="kv-b2 kv-square"
          disabled={rowNumber >= count - 1}
          onClick={(event) => move(event, rowNumber + 1)}
          type="button"
        >
          <Icon name="chevron" size={18} />
        </button>
      </span>
    </span>
  )
}
const NAMES: Record<string, string> = {
  hero: 'Top banner',
  stats: 'Numbers',
  cardGrid: 'Cards',
  steps: 'Steps',
  nextIntakes: 'Next intakes',
  disciplines: 'Disciplines',
  clientsStrip: 'Clients',
  testimonials: 'Testimonials',
  split: 'Text and photo',
  timeline: 'Timeline',
  team: 'Team',
  faq: 'Questions and answers',
  policySections: 'Policies',
  formEmbed: 'Form',
  ctaBand: 'Closing banner',
  text: 'Text',
  imageText: 'Photo and text',
  cards: 'Card list',
  callToAction: 'Call to action',
}
