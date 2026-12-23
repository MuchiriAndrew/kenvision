import { Link } from '@payloadcms/ui'
import { createLocalReq, type ListViewServerProps } from 'payload'
import React from 'react'
import { ARCHIVABLE } from '../../../lib/archive'
import { LISTS } from '../../../lib/bin'
import { Heading } from '../ui/Screen'
import { Table } from './Table'

/** Every list looks and works the same. What differs is in specs.ts. */
export const List = async (props: ListViewServerProps) => {
  const { collectionConfig, payload, searchParams, user } = props
  const { hasCreatePermission } = props as unknown as { hasCreatePermission?: boolean }
  const { slug } = collectionConfig
  const words = LISTS[slug]
  const base = `${payload.config.routes.admin}/collections/${slug}`
  const add = words.add && hasCreatePermission && (
    <Link className="kv-b1" href={`${base}/create`} prefetch={false}>
      {words.add}
    </Link>
  )
  return (
    <div className="kv-page">
      <Heading intro={words.intro} title={words.title}>
        {add}
      </Heading>
      <Table
        archivable={slug in ARCHIVABLE}
        base={base}
        collection={slug}
        empty={
          <section className="kv-card kv-empty">
            <h2>{words.empty}</h2>
            <p>{words.none}</p>
            {add && (
              <Link className="kv-b2" href={`${base}/create`} prefetch={false}>
                {words.add}
              </Link>
            )}
          </section>
        }
        noun={words.title.toLowerCase()}
        query={(searchParams || {}) as Record<string, string>}
        req={await createLocalReq({ user: (user as any) || undefined }, payload)}
      />
    </div>
  )
}
