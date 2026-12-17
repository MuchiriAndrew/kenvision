<script setup lang="ts">
const route = useRoute(), search = ref(String(route.query.search || '')), type = ref(String(route.query.type || ''))
const query = computed(() => ({ search: String(route.query.search || ''), type: String(route.query.type || ''), page: Number(route.query.page) || 1 }))
const { data, error } = await useFetch<any>('/api/library', { query })
const go = () => navigateTo({ path: '/library', query: { ...(search.value ? { search: search.value } : {}), ...(type.value ? { type: type.value } : {}) } })
const pager = (page: number) => ({ path: '/library', query: { ...route.query, page } })
useSeoMeta({ title: 'Training, articles and downloads | Kenvision Techniks', description: 'Search Kenvision training courses, articles, session dates and downloads.' })
</script>
<template>
  <main class="lp">
    <header class="lp-head"><div class="kv-wrap"><h1>Library</h1><p class="lp-lead">Courses, articles, training dates and downloads from Kenvision Techniks.</p></div></header>
    <section class="kv-wrap lp-list">
      <form class="library-search" role="search" @submit.prevent="go">
        <label>Search<input v-model="search" type="search" placeholder="Course, topic or resource"></label>
        <label>Show<select v-model="type"><option value="">Everything</option><option value="course">Courses</option><option value="article">Articles</option><option value="event">Training dates</option><option value="download">Downloads</option></select></label>
        <button class="kv-btn kv-btn-p" type="submit">Search</button>
      </form>
      <p v-if="error" role="alert">The library is temporarily unavailable. Please try again.</p>
      <template v-else>
        <p class="library-count" role="status">{{ data?.totalDocs ? `${data.totalDocs} results` : 'No results. Try a shorter word, such as “CCTV” or “records”.' }}</p>
        <div class="lp-cards"><LegacyCard v-for="item in data?.docs || []" :key="item.path" :item="item" :level="2" /></div>
        <nav v-if="data?.totalPages > 1" class="lp-pages" aria-label="Library pages"><NuxtLink v-if="data.hasPrevPage" :to="pager(data.page - 1)">Previous</NuxtLink><span>Page {{ data.page }} of {{ data.totalPages }}</span><NuxtLink v-if="data.hasNextPage" :to="pager(data.page + 1)">Next</NuxtLink></nav>
      </template>
    </section>
  </main>
</template>
<style scoped>
.library-search{display:grid;grid-template-columns:minmax(0,1fr) 220px auto;gap:16px;align-items:end}.library-search label{display:grid;gap:6px;font-size:14px;font-weight:600}.library-search .kv-btn{min-height:48px}.library-count{margin:24px 0;color:var(--kv-muted)}
@media(max-width:640px){.library-search{grid-template-columns:minmax(0,1fr)}}
</style>
