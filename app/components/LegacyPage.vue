<script setup lang="ts">
const props = defineProps<{ document: any }>()
const config = useRuntimeConfig(), doc = computed(() => props.document), { data: settings } = useSiteSettings()
const kind = computed(() => doc.value.template as string)
const training = computed(() => ['event', 'course'].includes(kind.value))
const when = computed(() => dateRange(doc.value.details.startsAt, doc.value.details.endsAt))
const hours = computed(() => dailyHours(doc.value.details.startsAt, doc.value.details.endsAt))
const ended = computed(() => kind.value === 'event' && Boolean(doc.value.details.endsAt) && new Date(doc.value.details.endsAt).getTime() < Date.now())
const booking = computed(() => `/contact?${new URLSearchParams({ about: [doc.value.title, when.value].filter(Boolean).join(', ') })}`)
const toc = computed(() => doc.value.sections.length > 2 ? doc.value.sections : [])
// Photos that would leave a hole in the text column sit beside the title instead.
// An article's photo is not shown twice when the text already contains it.
const inText = computed(() => kind.value === 'article' && doc.value.image && doc.value.html.includes(doc.value.image.url.split('/').pop().replace(/(?:-content)?\.\w+$/, '')))
const beside = computed(() => Boolean(doc.value.image) && !inText.value && !['download', 'topic'].includes(kind.value) && (training.value || doc.value.image.height > doc.value.image.width * 0.8 || doc.value.image.width < 700))
const showImage = computed(() => doc.value.image && !inText.value && !beside.value && !doc.value.html.startsWith('<figure') && !['download', 'topic'].includes(kind.value))
const months = computed(() => {
  const groups = new Map<string, any[]>()
  if (doc.value.listing === 'events') for (const item of doc.value.items || []) { const name = monthYear(item.startsAt); groups.set(name, [...(groups.get(name) || []), item]) }
  return [...groups]
})
const pageLink = (page: number) => `${doc.value.path}${page > 1 ? `?page=${page}` : ''}`
const size = (bytes?: number) => !bytes ? '' : bytes > 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1000))} KB`
const hideImage = (event: Event) => { const image = event.target; if (image instanceof HTMLImageElement) (image.closest('figure') || image).hidden = true }

const url = computed(() => String(config.public.siteUrl).replace(/\/$/, '') + doc.value.path)
const usualPhoto = computed(() => { const image = settings.value?.defaultSeo?.shareImage?.url; return image ? new URL(image, config.public.payloadUrl).href : undefined })
const description = computed(() => doc.value.seo?.description || doc.value.excerpt || doc.value.title)
useSeoMeta({
  title: () => `${doc.value.seo?.title || doc.value.title}${/kenvision/i.test(doc.value.seo?.title || doc.value.title) ? '' : ' | Kenvision Techniks'}`,
  description: () => description.value, ogTitle: () => doc.value.title, ogDescription: () => description.value, ogUrl: () => url.value,
  ogType: () => kind.value === 'article' ? 'article' : 'website', ogImage: () => doc.value.share || usualPhoto.value, twitterCard: 'summary_large_image',
  robots: () => config.public.staging || !doc.value.published ? 'noindex, nofollow' : 'index, follow',
})
useHead(() => {
  const price = String(doc.value.details.fee || '').match(/^(KES|USD) ([\d,]+)/), org = { '@type': 'Organization', name: 'Kenvision Techniks', url: config.public.siteUrl }
  const graph: any[] = [{ '@type': 'BreadcrumbList', itemListElement: [...doc.value.breadcrumbs, doc.value].map((x: any, i: number) => ({ '@type': 'ListItem', position: i + 1, name: x.title, item: new URL(x.path, config.public.siteUrl).href })) }]
  if (kind.value === 'article') graph.push({ '@type': 'Article', headline: doc.value.title, description: description.value, datePublished: doc.value.publishedAt, dateModified: doc.value.updatedAt, image: doc.value.image?.url, author: org, publisher: org, mainEntityOfPage: url.value })
  if (kind.value === 'event' && doc.value.details.startsAt) graph.push({ '@type': 'EducationEvent', name: doc.value.title, description: description.value, startDate: doc.value.details.startsAt, endDate: doc.value.details.endsAt, image: doc.value.image?.url, eventStatus: 'https://schema.org/EventScheduled', organizer: org, location: { '@type': 'Place', name: doc.value.details.venue || 'Kenvision Techniks Talent Centre', address: doc.value.details.address || 'Nairobi, Kenya' }, ...(price ? { offers: { '@type': 'Offer', price: price[2]!.replace(/,/g, ''), priceCurrency: price[1], url: url.value } } : {}) })
  return { link: [{ rel: 'canonical', href: url.value + (doc.value.page > 1 ? `?page=${doc.value.page}` : '') }], script: [{ type: 'application/ld+json', innerHTML: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c') }] }
})
</script>
<template>
  <main class="lp" :class="`lp-${kind}`">
    <header class="lp-head" :class="{ 'is-dark': training }">
      <div class="kv-wrap" :class="{ 'lp-split': beside }"><div>
        <nav class="lp-crumbs" aria-label="Breadcrumb"><template v-for="(crumb, i) in doc.breadcrumbs" :key="crumb.path"><span v-if="i" aria-hidden="true">/</span><NuxtLink :to="crumb.path">{{ crumb.title }}</NuxtLink></template></nav>
        <h1>{{ doc.title }}</h1>
        <p v-if="doc.lead" class="lp-lead">{{ doc.lead }}</p>
        <p v-if="kind === 'article'" class="lp-byline"><time v-if="doc.publishedAt" :datetime="doc.publishedAt">{{ longDate(doc.publishedAt) }}</time><span>{{ doc.minutes }} min read</span></p>
        <p v-if="!doc.published" class="lp-notice">Preview of unpublished content</p>
      </div><img v-if="beside" class="lp-photo" :src="doc.image.url" :width="doc.image.width" :height="doc.image.height" alt="" fetchpriority="high" @error="hideImage"></div>
    </header>

    <div v-if="kind !== 'topic' && (doc.html || showImage || training || doc.downloads.length)" class="kv-wrap lp-grid" :class="{ 'has-rail': training || toc.length }">
      <aside v-if="training || toc.length" class="lp-rail">
        <section v-if="training" class="lp-facts" aria-label="Training details">
          <p v-if="doc.details.fee" class="lp-price">{{ doc.details.fee }} <span v-if="doc.badge && !ended">{{ doc.badge }}</span></p>
          <p v-else class="lp-price lp-price--ask">Fee on request</p>
          <dl>
            <template v-if="when"><dt>Dates</dt><dd>{{ when }}</dd></template>
            <template v-if="hours"><dt>Daily</dt><dd>{{ hours }}</dd></template>
            <template v-if="doc.details.venue"><dt>Venue</dt><dd>{{ doc.details.venue }}<small v-if="doc.details.address">{{ doc.details.address }}</small></dd></template>
          </dl>
          <p v-if="ended" class="lp-notice" role="status">This session has ended.</p>
          <NuxtLink v-if="ended" to="/events/" class="kv-btn kv-btn-p">See upcoming dates</NuxtLink>
          <NuxtLink v-else-if="doc.apply" :to="doc.apply" class="kv-btn kv-btn-p">Apply for this session</NuxtLink>
          <NuxtLink v-else :to="booking" class="kv-btn kv-btn-p">{{ kind === 'event' ? 'Book this session' : 'Enquire about this course' }}</NuxtLink>
          <NuxtLink v-if="kind === 'course'" to="/schedule" class="kv-btn kv-btn-o">View current intakes</NuxtLink>
        </section>
        <nav v-if="toc.length" class="lp-toc" aria-label="On this page"><h2>On this page</h2><ol><li v-for="section in toc" :key="section.id"><a :href="`#${section.id}`">{{ section.title }}</a></li></ol></nav>
      </aside>

      <article class="lp-main">
        <img v-if="showImage" class="lp-cover" :src="doc.image.url" :width="doc.image.width" :height="doc.image.height" alt="" fetchpriority="high" @error="hideImage">
        <section v-if="doc.downloads.length" class="lp-files"><h2>{{ doc.downloads.length > 1 ? 'Files' : 'Download' }}</h2><a v-for="file in doc.downloads" :key="file.url" :href="file.url" target="_blank" rel="noopener"><span class="lp-file-type">{{ file.type }}</span><span><b>{{ file.label }}</b><small>{{ size(file.size) }}</small></span><span class="lp-file-go">Download</span></a></section>
        <p v-else-if="kind === 'download'" class="lp-notice">This file is available from our training team. <NuxtLink :to="booking">Request a copy</NuxtLink></p>
        <!-- eslint-disable-next-line vue/no-v-html -- sanitised by the CMS on save -->
        <div v-if="doc.html" class="prose" @error.capture="hideImage" v-html="doc.html" />
        <section v-else-if="training && doc.dates.length"><h2 class="lp-dates">Upcoming dates</h2><LegacySessions :items="doc.dates" /></section>
        <p v-if="doc.topics.length" class="lp-topics"><span>Filed under</span><NuxtLink v-for="topic in doc.topics" :key="topic.path" :to="topic.path">{{ topic.title }}</NuxtLink></p>
      </article>
    </div>

    <section v-if="doc.listing === 'events'" class="kv-wrap lp-list">
      <p v-if="!months.length">New dates are being prepared. <NuxtLink to="/contact">Ask about upcoming sessions</NuxtLink></p>
      <section v-for="[month, items] in months" :key="month" class="lp-month"><h2>{{ month }}</h2><LegacySessions :items="items" /></section>
    </section>
    <section v-else-if="doc.items" class="kv-wrap lp-list">
      <p v-if="!doc.items.length">Nothing has been filed here yet. <NuxtLink to="/library">Browse the library</NuxtLink></p>
      <div class="lp-cards"><LegacyCard v-for="item in doc.items" :key="item.path" :item="item" :level="2" /></div>
      <nav v-if="doc.pages > 1" class="lp-pages" aria-label="Pages"><a v-if="doc.page > 1" :href="pageLink(doc.page - 1)" rel="prev">Previous</a><span>Page {{ doc.page }} of {{ doc.pages }}</span><a v-if="doc.page < doc.pages" :href="pageLink(doc.page + 1)" rel="next">Next</a></nav>
    </section>

    <section v-if="doc.children.length" class="lp-band"><div class="kv-wrap"><h2>In this section</h2><ul class="lp-children"><li v-for="child in doc.children" :key="child.path"><NuxtLink :to="child.path">{{ child.title }}</NuxtLink><p v-if="child.excerpt">{{ child.excerpt }}</p></li></ul></div></section>
    <section v-if="doc.dates.length && doc.html" class="lp-band"><div class="kv-wrap"><h2>{{ kind === 'event' ? 'Other dates for this training' : 'Upcoming dates' }}</h2><LegacySessions :items="doc.dates" /></div></section>
    <section v-if="doc.related.length" class="lp-band"><div class="kv-wrap"><h2>{{ kind === 'article' ? 'More articles' : 'Upcoming training' }}</h2><div class="lp-cards"><LegacyCard v-for="item in doc.related" :key="item.path" :item="item" /></div></div></section>
    <section v-if="!training" class="lp-cta"><div class="kv-wrap"><div><h2>Learn it hands-on</h2><p>Short practical courses at the Kenvision Techniks Talent Centre in Nairobi.</p></div><div><NuxtLink to="/schedule" class="kv-btn kv-btn-p">See the training schedule</NuxtLink><NuxtLink to="/contact" class="kv-btn kv-btn-o">Talk to us</NuxtLink></div></div></section>
  </main>
</template>
<style>
.lp{color:var(--kv-ink)}
.lp-head{padding:36px 0 40px;background:var(--kv-ground);border-bottom:1px solid var(--kv-line)}
.lp-head h1{max-width:22em;font-size:clamp(29px,3.6vw,46px);line-height:1.14;letter-spacing:-.025em;text-wrap:balance}
.lp-crumbs{display:flex;flex-wrap:wrap;gap:4px 10px;margin-bottom:22px;font-size:14px;color:var(--kv-muted)}.lp-crumbs a{text-decoration:none}.lp-crumbs a:hover{text-decoration:underline}
.lp-lead{max-width:44em;text-wrap:pretty;margin-top:18px;font-size:18px;line-height:1.65;color:var(--kv-muted)}
.lp-byline{display:flex;gap:20px;margin-top:20px;font-size:14px;color:var(--kv-muted)}.lp-byline span::before{content:"·";margin-right:20px}
.lp-head.is-dark{background:var(--kv-ink);border:0;color:#fff;padding-bottom:48px}.is-dark .lp-crumbs,.is-dark .lp-lead{color:#c5cae4}
.lp-notice{margin-top:16px;padding:12px 16px;border-radius:6px;background:#fff6e5;color:#6b4700;font-size:15px}

.lp-grid{display:grid;grid-template-columns:minmax(0,740px);justify-content:center;gap:0 72px;padding-top:44px;padding-bottom:72px}
.lp-grid.has-rail{grid-template-columns:minmax(0,740px) 320px;justify-content:space-between}
.has-rail .lp-main{grid-column:1;grid-row:1}.lp-main{min-width:0}
.lp-rail{grid-column:2;grid-row:1;align-self:start;position:sticky;top:104px;display:grid;gap:28px;max-height:calc(100vh - 124px);overflow:auto}
.lp-facts{display:grid;gap:14px;padding:26px;border:1px solid var(--kv-line);border-radius:var(--kv-radius);background:#fff}
.lp-price{font:700 30px/1.15 var(--kv-display);letter-spacing:-.02em}.lp-price span{display:inline-block;margin-top:8px;padding:4px 10px;border-radius:4px;background:#fdecec;color:#b01c23;font:600 13px/1.4 var(--kv-font);letter-spacing:0}.lp-price--ask{font-size:22px}
.lp-facts dl{display:grid;gap:0;margin:0}.lp-facts dt{padding-top:12px;border-top:1px solid var(--kv-line);font-size:13px;color:var(--kv-muted)}.lp-facts dd{margin:2px 0 12px;font-size:15.5px;font-weight:600;line-height:1.45}.lp-facts dd small{display:block;font-weight:400;font-size:14px;color:var(--kv-muted)}.lp-facts .lp-notice{margin:0}
.lp-toc h2{margin:0 0 12px;font:600 14px/1.4 var(--kv-font);letter-spacing:0;color:var(--kv-ink)}.lp-toc ol{list-style:none;margin:0;padding:0;border-left:2px solid var(--kv-line)}.lp-toc a{display:block;padding:6px 0 6px 16px;font-size:14px;line-height:1.45;color:var(--kv-muted);text-decoration:none}.lp-toc a:hover{color:var(--kv-blue);box-shadow:-2px 0 0 var(--kv-blue)}
.lp-cover{display:block;width:100%;height:auto;max-height:460px;object-fit:cover;border-radius:var(--kv-radius);margin-bottom:36px}
.lp-split{display:grid;grid-template-columns:minmax(0,1fr) 400px;gap:56px;align-items:center}.lp-photo{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;object-position:50% 30%;border-radius:var(--kv-radius);background:var(--kv-line)}
.lp-photo[hidden],.lp-cover[hidden],.prose [hidden]{display:none}

.prose{font-size:17px;line-height:1.75;color:#2b3050;overflow-wrap:break-word}
.prose>:first-child{margin-top:0}.prose>:last-child{margin-bottom:0}
.prose p{margin:0 0 1.2em}
.prose h2,.prose h3,.prose h4{color:var(--kv-ink);font-family:var(--kv-display);text-wrap:balance;scroll-margin-top:110px}
.prose h2{margin:1.9em 0 .6em;font-size:27px;line-height:1.25;letter-spacing:-.02em}.prose h3{margin:1.7em 0 .5em;font-size:21px;line-height:1.3;letter-spacing:-.01em}.prose h4{margin:1.5em 0 .4em;font-size:18px;line-height:1.4}
.prose h2+h3,.prose h3+h4{margin-top:.8em}
.prose a{color:var(--kv-blue);text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px}.prose a:hover{text-decoration-thickness:2px}
.prose ul,.prose ol{margin:0 0 1.3em;padding-left:1.4em}.prose ul{list-style:disc}.prose ol{list-style:decimal}.prose li{margin:.4em 0;padding-left:.25em}.prose li::marker{color:var(--kv-blue)}.prose li>ul,.prose li>ol{margin:.3em 0 .5em}
.prose blockquote{margin:1.8em 0;padding:4px 0 4px 24px;border-left:3px solid var(--kv-blue);font-size:19px;line-height:1.6;color:var(--kv-ink)}.prose blockquote p{margin:0}
.prose hr{margin:2.4em 0;border:0;border-top:1px solid var(--kv-line)}
.prose img,.prose video{display:block;max-width:100%;height:auto;border-radius:var(--kv-radius)}
.prose figure{margin:2em 0}.prose figcaption{margin-top:10px;font-size:14px;line-height:1.5;color:var(--kv-muted)}
.prose .media img{max-height:560px;width:auto;margin:0 auto}.prose .media-center:not(.is-portrait):not(.is-small) img{width:100%;object-fit:cover}
.prose .is-portrait img{max-height:480px}.prose .is-small img{max-width:240px}
.prose .media-left,.prose .media-right{max-width:300px;margin-top:.4em;margin-bottom:1.2em}.prose .media-left{float:left;margin-right:32px}.prose .media-right{float:right;margin-left:32px}.prose .table-scroll,.prose .gallery,.prose .video,.prose .media-center{clear:both}.prose ul,.prose ol,.prose blockquote{display:flow-root}
.prose::after{content:"";display:block;clear:both}
.prose .gallery{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:2em 0}.prose .gallery-3{grid-template-columns:repeat(3,minmax(0,1fr))}.prose .gallery figure{margin:0}.prose .gallery img{width:100%;aspect-ratio:4/3;object-fit:cover}
.prose .video iframe,.prose .video video{display:block;width:100%;aspect-ratio:16/9;border:0;border-radius:var(--kv-radius);background:var(--kv-ink)}
.prose .table-scroll{margin:1.8em 0;overflow-x:auto;border:1px solid var(--kv-line);border-radius:var(--kv-radius)}.prose table{width:100%;border-collapse:collapse;font-size:15px;line-height:1.5}.prose th,.prose td{padding:12px 16px;text-align:left;vertical-align:top;border-bottom:1px solid var(--kv-line)}.prose tr:last-child>*{border-bottom:0}.prose thead th{background:var(--kv-ground);color:var(--kv-ink);font-weight:600;font-size:14px}.prose td img{max-width:96px}

.lp-files{margin-bottom:36px}.lp-files h2{margin-bottom:14px;font-size:22px}.lp-files a{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:18px;align-items:center;padding:18px 20px;border:1px solid var(--kv-line);border-radius:var(--kv-radius);text-decoration:none}.lp-files a+a{margin-top:10px}.lp-files a:hover{border-color:var(--kv-blue)}.lp-files b{display:block;line-height:1.4;overflow-wrap:anywhere}.lp-files small{font-size:14px;color:var(--kv-muted)}.lp-file-type{padding:12px 8px;min-width:52px;border-radius:6px;background:var(--kv-ground);color:var(--kv-blue);font-weight:700;font-size:13px;text-align:center}.lp-file-go{color:var(--kv-blue);font-weight:600}
.lp-dates{margin-bottom:18px;font-size:26px}.lp-topics{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:44px;padding-top:24px;border-top:1px solid var(--kv-line);font-size:14px}.lp-topics span{color:var(--kv-muted);margin-right:4px}.lp-topics a{padding:5px 12px;border:1px solid var(--kv-line);border-radius:6px;text-decoration:none;color:var(--kv-ink)}.lp-topics a:hover{border-color:var(--kv-blue);color:var(--kv-blue)}
.lp-list{padding-top:44px;padding-bottom:72px}.lp-list a:not(.lc a,.ls a){color:var(--kv-blue)}.lp-month+.lp-month{margin-top:48px}.lp-month h2{margin-bottom:16px;font-size:26px}
.lp-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}
.lp-pages{display:flex;justify-content:center;align-items:center;gap:24px;margin-top:40px;font-size:15px;color:var(--kv-muted)}.lp-pages a{padding:10px 18px;border:1px solid var(--kv-line);border-radius:6px;text-decoration:none;font-weight:600}
.lp-band{padding:56px 0 64px;background:var(--kv-ground);border-top:1px solid var(--kv-line)}.lp-band+.lp-band{padding-top:0;border-top:0}.lp-band h2{margin-bottom:24px;font-size:28px}.lp-band .lc h3{margin:0}
.lp-band .ls time{background:#fff}
.lp-children{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 48px}.lp-children li{position:relative;padding:18px 0;border-top:1px solid var(--kv-line)}.lp-children a{font-weight:600;font-size:17px;line-height:1.4;color:var(--kv-ink);text-decoration:none}.lp-children a::after{content:"";position:absolute;inset:0}.lp-children li:hover a{color:var(--kv-blue)}.lp-children p{margin-top:6px;font-size:14.5px;line-height:1.55;color:var(--kv-muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.lp-cta{padding:44px 0;border-top:1px solid var(--kv-line)}.lp-cta .kv-wrap{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:24px}.lp-cta h2{font-size:24px;margin-bottom:6px}.lp-cta p{color:var(--kv-muted)}.lp-cta .kv-wrap>div:last-child{display:flex;flex-wrap:wrap;gap:12px}

@media(max-width:1080px){.lp-split{grid-template-columns:minmax(0,1fr) 300px;gap:32px}.lp-grid.has-rail{grid-template-columns:minmax(0,1fr) 280px;gap:0 40px}}
@media(max-width:900px){
 .lp-grid.has-rail{grid-template-columns:minmax(0,1fr);gap:32px}.lp-rail,.has-rail .lp-main{grid-column:1;grid-row:auto}.lp-rail{position:static;max-height:none;overflow:visible}.lp-toc{display:none}.lp-article .lp-rail,.lp-page .lp-rail,.lp-download .lp-rail{display:none}
 .lp-cards{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:640px){
 .lp-split{grid-template-columns:minmax(0,1fr);gap:24px}.lp-head{padding:24px 0 30px}.lp-lead{font-size:17px}.lp-grid{padding-top:28px;padding-bottom:52px}.prose{font-size:16.5px;line-height:1.7}.prose h2{font-size:24px}.prose h3{font-size:20px}
 .prose .media-left,.prose .media-right{float:none;max-width:100%;margin:1.6em 0}.prose .gallery-3{grid-template-columns:repeat(2,minmax(0,1fr))}
 .lp-cards,.lp-children{grid-template-columns:minmax(0,1fr)}.lp-files a{grid-template-columns:auto minmax(0,1fr)}.lp-file-go{grid-column:2}
 .prose table:has(td[data-label]){min-width:0}.prose table:has(td[data-label]) thead{display:none}.prose table:has(td[data-label]) tr{display:block;padding:14px 16px;border-bottom:1px solid var(--kv-line)}.prose table:has(td[data-label]) tr:last-child{border:0}.prose table:has(td[data-label]) td{display:block;padding:4px 0;border:0}.prose td[data-label]::before{content:attr(data-label);display:block;font-size:13px;color:var(--kv-muted)}
 .lp-cta .kv-btn{width:100%}.lp-cta .kv-wrap>div:last-child{width:100%}
}
</style>
