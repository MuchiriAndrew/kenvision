import { Link } from '@payloadcms/ui'
import type { PayloadRequest, Where } from 'payload'
import React from 'react'
import { live } from '../../../lib/archive'
import { withContext } from '../../../lib/context'
import { placesByIntake } from '../../../lib/intakes'
import { Icon } from '../frame/Icon'
import { Chip } from '../ui/kit'
import { Search } from './Search'
import { SPECS, type Filter } from './specs'

export const ROWS = [10, 25, 50]
type Query = Record<string, string | string[] | undefined>
export const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) || ''
/** 1 2 3 4 … 110, always with the first, the last and the ones beside the current page. */
export const pageList = (page: number, pages: number) => {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1)
  const near = page <= 3 ? [1, 2, 3, 4] : page >= pages - 2 ? [pages - 3, pages - 2, pages - 1, pages] : [page - 1, page, page + 1]
  const all = [...new Set([1, ...near, pages])].sort((a, b) => a - b)
  return all.flatMap((n, i) => (i && n - all[i - 1] > 1 ? [0, n] : [n]))
}
/** Keeps the search and filter when one of them changes. Anything new starts at page 1. */
export const hrefFor = (base: string, now: Query, change: Record<string, string>) => {
  const next = new URLSearchParams()
  for (const key of ['q', 'show', 'rows', 'p']) {
    const value = key in change ? change[key] : key === 'p' ? '' : one(now[key])
    if (value) next.set(key, value)
  }
  const text = next.toString()
  return text ? `${base}?${text}` : base
}

export const Pager = ({ base, query, page, pages, rows, total, fixed }: { base: string; query: Query; page: number; pages: number; rows: number; total: number; fixed?: boolean }) => {
  const from = (page - 1) * rows + 1
  const step = (to: number, off: boolean, children: React.ReactNode) =>
    off ? (
      <span aria-disabled="true" className="kv-b2 kv-b2--off">
        {children}
      </span>
    ) : (
      <Link className="kv-b2" href={hrefFor(base, query, { p: String(to) })} prefetch={false}>
        {children}
      </Link>
    )
  return (
    <div className="kv-foot">
      <span className="kv-mute">
        {`${from.toLocaleString('en-US')}–${Math.min(total, page * rows).toLocaleString('en-US')} of ${total.toLocaleString('en-US')}`}
      </span>
      {total > ROWS[0] && !fixed && (
        <span aria-label="Rows per page" className="kv-foot__rows" role="group">
          <span className="kv-mute">Rows per page</span>
          {ROWS.map((n) => (
            <Link
              aria-current={n === rows ? 'true' : undefined}
              className="kv-pill"
              href={hrefFor(base, query, { rows: n === ROWS[0] ? '' : String(n) })}
              key={n}
              prefetch={false}
            >
              {n}
            </Link>
          ))}
        </span>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="kv-foot__pages">
          {step(
            page - 1,
            page <= 1,
            <React.Fragment>
              <Icon name="left" size={18} /> Previous
            </React.Fragment>,
          )}
          {pageList(page, pages).map((n, i) =>
            n ? (
              <Link
                aria-current={n === page ? 'page' : undefined}
                aria-label={`Page ${n}`}
                className="kv-page-number"
                href={hrefFor(base, query, { p: String(n) })}
                key={i}
                prefetch={false}
              >
                {n}
              </Link>
            ) : (
              <span className="kv-page-gap" key={i}>
                …
              </span>
            ),
          )}
          {step(
            page + 1,
            page >= pages,
            <React.Fragment>
              Next <Icon name="right" size={18} />
            </React.Fragment>,
          )}
        </nav>
      )}
    </div>
  )
}

/** Search, filters, table and page numbers. The change history uses it too. */
export const Table = async ({
  req: given,
  collection,
  base,
  query,
  noun,
  empty,
  archivable,
}: {
  req: PayloadRequest
  collection: string
  base: string
  query: Query
  noun: string
  empty?: React.ReactNode
  archivable?: boolean
}) => {
  const spec = SPECS[collection]
  const req = collection === 'intakes' ? withContext(given, { places: await placesByIntake(given) }) : given
  const cms = req.payload as any
  const read = { collection, overrideAccess: false, user: req.user, req }
  const q = one(query.q).trim().slice(0, 100)
  const show = one(query.show)
  const rows = ROWS.includes(Number(one(query.rows))) ? Number(one(query.rows)) : ROWS[0]
  const archived = show === 'archived' && archivable

  const always: Where[] = [...(spec.where ? [spec.where] : [])]
  const count = async (where: Where[]) => (await cms.count({ ...read, where: { and: where } })).totalDocs as number
  const [everything, put] = await Promise.all([
    count([...always, ...(archivable ? [live] : [])]),
    archivable ? count([...always, { archivedAt: { exists: true } }]) : 0,
  ])
  let filters: Filter[] = spec.filters || []
  if (spec.filterBy) {
    const values = await cms.findDistinct({ ...read, field: spec.filterBy, limit: 50, sort: spec.filterBy })
    filters = values.values
      .map((row: any) => row[spec.filterBy!])
      .filter(Boolean)
      .map((value: string) => ({ value, label: value, where: { [spec.filterBy!]: { equals: value } } }))
  }
  const chosen = filters.find((filter) => filter.value === show)
  const where: Where = {
    and: [
      ...always,
      ...(archivable ? [archived ? { archivedAt: { exists: true } } : live] : []),
      ...(chosen?.where ? [chosen.where] : []),
      ...(q ? [{ or: spec.search.map((field) => ({ [field]: { contains: q } })) }] : []),
    ],
  }
  const find = { ...read, where, sort: spec.sort, depth: spec.depth || 0 }
  let docs: any[]
  let total: number
  let page = Math.max(1, Math.floor(Number(one(query.p))) || 1)
  if (spec.worked) {
    // This status is worked out from the dates, so the database cannot filter on it.
    const all = (await cms.find({ ...find, pagination: false })).docs
    const kept = chosen ? all.filter((doc: any) => spec.worked!(doc) === chosen.value) : all
    total = kept.length
    page = Math.min(page, Math.max(1, Math.ceil(total / rows)))
    docs = kept.slice((page - 1) * rows, page * rows)
  } else {
    let found = await cms.find({ ...find, limit: rows, page })
    if (!found.docs.length && found.totalDocs) found = await cms.find({ ...find, limit: rows, page: found.totalPages })
    docs = found.docs
    total = found.totalDocs
    page = found.page || 1
  }
  const pages = Math.max(1, Math.ceil(total / rows))

  if (!everything && !put) return <React.Fragment>{empty}</React.Fragment>
  const pill = (value: string, text: string, on: boolean) => (
    <Link
      aria-current={on ? 'true' : undefined}
      className="kv-pill"
      href={hrefFor(base, query, { show: value })}
      key={value || 'all'}
      prefetch={false}
    >
      {text}
    </Link>
  )
  return (
    <React.Fragment>
      <Search key={base} label={`Search ${noun}`} />
      <div aria-label="Show" className="kv-pills" role="group">
        {pill('', 'All', !chosen && !archived)}
        {filters.map((filter) => pill(filter.value, filter.label, chosen === filter && !archived))}
        {put > 0 && pill('archived', 'Archived', Boolean(archived))}
      </div>
      {collection === 'change-history' && (
        <p className="kv-notice kv-notice--plain">
          Kept for good. Nobody can change or delete this list, not even a super admin.
        </p>
      )}
      {!total ? (
        <section className="kv-card kv-empty">
          <p>
            {!everything && !archived && !q && !chosen
              ? 'Everything here is archived.'
              : 'Nothing matches. Try a different search or choose All.'}
          </p>
        </section>
      ) : (
        <React.Fragment>
          <div className="kv-table" tabIndex={0} role="region" aria-label={noun.replace(/^./, (c) => c.toUpperCase())}>
            <table>
              <thead>
                <tr>
                  {spec.columns.map((column) => (
                    <th key={column} scope="col">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {docs.map((doc) => (
                  <tr key={doc.id}>
                    {spec.cells(doc).map((text, index) => (
                      <td key={index}>
                        {index === 0 && collection !== 'change-history' ? (
                          <Link href={`${base}/${doc.id}`} prefetch={false}>
                            {text || 'No name'}
                          </Link>
                        ) : spec.columns[index] === 'Status' ? (
                          <Chip kind={archived ? 'off' : undefined}>{archived ? 'Archived' : text}</Chip>
                        ) : index === 0 ? (
                          <strong>{text}</strong>
                        ) : (
                          text
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager base={base} page={page} pages={pages} query={query} rows={rows} total={total} />
        </React.Fragment>
      )}
    </React.Fragment>
  )
}
