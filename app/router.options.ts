import type { RouterConfig } from '@nuxt/schema'

const plain = (path: string) => path.replace(/\/$/, '')

/** Nuxt's own rules, plus the pages from the old website. Those are drawn outside NuxtPage (see app.vue),
 *  so the signal Nuxt waits for before scrolling never comes, and visitors stayed at the foot of the new page. */
export default <RouterConfig>{
  async scrollBehavior(to, from, saved) {
    const nuxtApp = useNuxtApp(), router = useRouter()
    const imported = useState<any>('legacy-document', () => null)
    const samePage = plain(to.path) === plain(from.path)
    const place = saved || (to.hash ? { el: to.hash } : { left: 0, top: 0 })
    // Within one page the site glides. Filters in the address leave visitors where they are, but the next page of a list starts at the top.
    // A link to the page they are already on.
    if (to.fullPath === from.fullPath) return place
    if (samePage && !(imported.value && to.query.page !== from.query.page))
      return to.hash || from.hash ? place : false
    if (from.matched.length) {
      if (imported.value) await nextTick()
      else await new Promise<void>((done) => nuxtApp.hooks.hookOnce('page:loading:end', () => { requestAnimationFrame(() => done()) }))
      // They have already gone somewhere else.
      if (router.currentRoute.value.fullPath !== to.fullPath) return false
    }
    return { ...place, behavior: 'instant' }
  },
}
