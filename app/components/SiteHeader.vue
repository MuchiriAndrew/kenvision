<script setup lang="ts">
const menuOpen = ref(false)
const config = useRuntimeConfig()
const { data: settings } = await useFetch<any>('/api/cms/site-settings', {
  key: 'site-settings-header',
  default: () => null,
})
const fallbackLinks = [
  { label: 'Training schedule', url: '/schedule' },
  { label: 'Corporate training', url: '/corporate' },
  { label: 'Services', url: '/services' },
  { label: 'About', url: '/about' },
  { label: 'Contact', url: '/contact' },
]
const links = computed(() => settings.value?.navigation?.length ? settings.value.navigation : fallbackLinks)
</script>

<template>
  <div v-if="settings?.announcementBar?.enabled" class="announcement-bar"><a :href="settings.announcementBar.link||'/schedule'">{{settings.announcementBar.text}}</a></div><header class="kv-header">
    <div class="kv-wrap kv-header-row">
      <a href="/" class="kv-wordmark" aria-label="Kenvision Techniks home">
        <img v-if="settings?.logo?.url" :src="settings.logo.url.startsWith('http') ? settings.logo.url : `${config.public.payloadUrl}${settings.logo.url}`" :alt="settings.brandName || 'Kenvision Techniks'" :width="settings.logo.width||281" :height="settings.logo.height||120" class="kv-logo">
        <template v-else><span>{{ settings?.brandName || 'Kenvision' }}</span><small>TECHNIKS</small></template>
      </a>
      <nav class="kv-nav" aria-label="Main navigation">
        <a v-for="link in links" :key="link.url" :href="link.url">{{ link.label }}</a>
      </nav>
      <div class="kv-actions">
        <a class="kv-btn kv-btn-o" href="/login">Student login</a>
        <a class="kv-btn kv-btn-p" href="/schedule">Apply now</a>
      </div>
      <button class="kv-menu-btn" type="button" :aria-expanded="menuOpen" aria-label="Toggle navigation" @click="menuOpen = !menuOpen">
        <span /><span /><span />
      </button>
    </div>
    <nav v-if="menuOpen" class="kv-mobile-nav" aria-label="Mobile navigation">
      <a v-for="link in links" :key="link.url" :href="link.url" @click="menuOpen = false">{{ link.label }}</a>
      <a href="/login">Student login</a>
      <a href="/schedule">Apply now</a>
    </nav>
  </header>
</template>

<style scoped>
.kv-wordmark { display:flex; flex-direction:column; text-decoration:none; color:#12163A; font:700 25px/1 'Inter Tight',Inter,sans-serif; letter-spacing:-1px }
.kv-wordmark small { margin-top:3px; color:#2F3C9A; font:700 9px/1 Inter,sans-serif; letter-spacing:3px }
.kv-logo { display:block; height:52px; width:auto; max-width:190px; max-height:52px; object-fit:contain }
.kv-menu-btn { display:none; border:0; background:none; padding:10px }
.kv-menu-btn span { display:block; width:22px; height:2px; margin:4px; background:#12163A }
.kv-mobile-nav { display:none }
@media(max-width:900px) { .kv-nav,.kv-actions { display:none!important } .kv-menu-btn { display:block } .kv-mobile-nav { display:flex; flex-direction:column; gap:8px; padding:10px 24px 22px; border-top:1px solid #E3E5EF } .kv-mobile-nav a { padding:8px 0; color:#12163A; text-decoration:none } }
</style>
