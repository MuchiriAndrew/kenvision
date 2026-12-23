import { DefaultListView, Link } from '@payloadcms/ui'
import { createLocalReq, type ListViewServerProps } from 'payload'
import React from 'react'
import { LISTS } from '../../../lib/bin'
import { plural } from '../../../lib/text'
import { photoUses } from '../../../lib/used'
import { Heading } from '../ui/Screen'
import { OnPage } from './OnPage'
import { Search } from './Search'
import { one, Pager } from './Table'

const ROWS = 24
const Gallery = async ({ payload, searchParams, user, mayAdd }: ListViewServerProps & { mayAdd: boolean }) => {
  const req = await createLocalReq({ user: (user as any) || undefined }, payload)
  const query = (searchParams || {}) as Record<string, string>
  const q = one(query.q).trim().slice(0, 100)
  const base = `${payload.config.routes.admin}/collections/media`
  const read = { collection: 'media' as const, overrideAccess: false, user: req.user, req }
  const { totalDocs: all } = await payload.count(read)
  const find = (page: number) =>
    payload.find({
      ...read,
      where: q ? { or: [{ alt: { contains: q } }, { filename: { contains: q } }] } : {},
      sort: '-createdAt',
      limit: ROWS,
      page,
      depth: 0,
    })
  let found = await find(Math.max(1, Math.floor(Number(one(query.p))) || 1))
  if (!found.docs.length && found.totalDocs) found = await find(found.totalPages)
  const uses = await photoUses(req, found.docs)
  return (
    <div className="kv-page">
      <Heading
        intro={all ? `${plural(all, 'photo')}. ${LISTS.media.intro}` : LISTS.media.intro}
        title={LISTS.media.title}
      >
        {mayAdd && (
          <Link className="kv-b1" href={`${base}/create`} prefetch={false}>
            {LISTS.media.add}
          </Link>
        )}
      </Heading>
      {all > 0 && <Search label="Search media" />}
      {!found.totalDocs ? (
        <section className="kv-card kv-empty">
          {all ? (
            <p>Nothing matches. Try a different search.</p>
          ) : (
            <React.Fragment>
              <h2>{LISTS.media.empty}</h2>
              <p>{LISTS.media.none}</p>
            </React.Fragment>
          )}
        </section>
      ) : (
        <React.Fragment>
          <ul className="kv-photos">
            {found.docs.map((photo) => (
              <li key={photo.id}>
                <Link href={`${base}/${photo.id}`} prefetch={false}>
                  <span className="kv-photos__box">
                    {photo.mimeType?.startsWith('image/') ? (
                      <img alt="" loading="lazy" src={photo.sizes?.thumb?.url || photo.url || ''} />
                    ) : (
                      photo.filename
                    )}
                  </span>
                  <strong>{photo.alt || photo.filename}</strong>
                </Link>
                <span className="kv-mute">{uses.get(photo.id)}</span>
              </li>
            ))}
          </ul>
          <Pager
            base={base}
            fixed
            page={found.page || 1}
            pages={found.totalPages}
            query={query}
            rows={ROWS}
            total={found.totalDocs}
          />
        </React.Fragment>
      )}
    </div>
  )
}

const SERVER = ['collectionConfig', 'data', 'i18n', 'limit', 'listSearchableFields', 'locale', 'params', 'payload', 'permissions', 'searchParams', 'user', 'payloadConfig', 'importMap']
/** Our gallery on its own page. Payload's own list when a form opens it to choose a photo. */
export const Photos = (props: ListViewServerProps) => {
  const own: any = Object.fromEntries(Object.entries(props).filter(([key]) => !SERVER.includes(key)))
  return (
    <OnPage inDrawer={<DefaultListView {...own} />}>
      <Gallery {...props} mayAdd={Boolean(own.hasCreatePermission)} />
    </OnPage>
  )
}
