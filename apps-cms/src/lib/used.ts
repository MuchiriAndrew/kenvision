import type { PayloadRequest } from 'payload'
import { idOf } from '../access/roles'

/** Every photo a page mentions, wherever its sections keep it. */
const photosIn = (value: any, found = new Set<string>(), key = ''): Set<string> => {
  if (Array.isArray(value)) for (const item of value) photosIn(item, found, key)
  else if (value && typeof value === 'object') for (const [name, item] of Object.entries(value)) photosIn(item, found, name)
  else if (value != null && /image|photo|logo|poster/i.test(key)) found.add(String(value))
  return found
}
const words = (places: string[]) => {
  const list = [...new Set(places)]
  if (!list.length) return 'Not used yet'
  if (list.length <= 2) return `Used on ${list.join(' and ')}`
  return `Used on ${list[0]} and ${list.length - 1} other pages`
}

/** Where each photo on the screen is used. It is looked up, because nothing stores it. */
export async function photoUses(req: PayloadRequest, photos: { id: string | number; filename?: string | null }[]) {
  const ids = photos.map((photo) => photo.id)
  const cms = req.payload as any
  const all = async (collection: string, where: any = {}, select?: any) =>
    (await cms.find({ collection, where, select, pagination: false, depth: 0, overrideAccess: true, req })).docs
  // Where a page's text points at the file. A bare name like "px" would be found in every page.
  const stem = (name?: string | null) => (name ? `/file/${name.replace(/\.\w+$/, '')}` : '')
  const [pages, courses, intakes, clients, people, team, articles, settings] = await Promise.all([
    all('content-pages', { archivedAt: { exists: false } }),
    all('courses', { image: { in: ids } }, { title: true, image: true }),
    all('intakes', { heroImage: { in: ids } }, { name: true, heroImage: true }),
    all('clients', { logo: { in: ids } }, { name: true, logo: true }),
    all('testimonials', { photo: { in: ids } }, { person: true, photo: true }),
    all('team-members', { photo: { in: ids } }, { name: true, photo: true }),
    all(
      'legacy-content',
      {
        or: [
          { featuredImage: { in: ids } },
          ...photos.filter((p) => stem(p.filename)).map((p) => ({ bodyHtml: { contains: stem(p.filename) } })),
        ],
      },
      { title: true, featuredImage: true, bodyHtml: true },
    ),
    cms.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true, req }),
  ])
  const onPages = pages.map((page: any) => ({ title: page.title, photos: photosIn(page) }))
  const everywhere = photosIn({ logo: settings.logo, logoLight: settings.logoLight, shareImage: settings.defaultSeo?.shareImage })
  return new Map(
    photos.map((photo) => {
      const id = String(photo.id)
      const uses = (list: any[], field: string, title: string) =>
        list.filter((doc) => String(idOf(doc[field])) === id).map((doc) => doc[title])
      return [
        photo.id,
        words([
          ...onPages.filter((page: any) => page.photos.has(id)).map((page: any) => page.title),
          ...(everywhere.has(id) ? ['every page'] : []),
          ...(uses(clients, 'logo', 'name').length || uses(people, 'photo', 'person').length ? ['Home'] : []),
          ...(uses(team, 'photo', 'name').length ? ['About'] : []),
          ...uses(courses, 'image', 'title'),
          ...uses(intakes, 'heroImage', 'name'),
          ...articles
            .filter(
              (doc: any) =>
                String(idOf(doc.featuredImage)) === id ||
                (stem(photo.filename) && doc.bodyHtml?.includes(stem(photo.filename))),
            )
            .map((doc: any) => doc.title),
        ]),
      ]
    }),
  )
}
