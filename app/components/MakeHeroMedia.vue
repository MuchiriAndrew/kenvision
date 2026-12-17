<script setup lang="ts">
const props = defineProps<{ media: any }>()
const originalPoster = computed(() => props.media?.sourceUrl?.endsWith('#asset=hero-poster.jpg'))
const { data: assets } = originalPoster.value ? await useFetch<any>('/api/cms/reference-assets', { key: 'make-reference-assets' }) : { data: ref(null) }
</script>
<template>
  <CmsImage :media="media" hero class="public-hero-image" />
  <video v-if="assets?.['hero-cctv.mp4']" class="public-hero-image public-hero-video" :src="cmsImage(assets['hero-cctv.mp4'])" :poster="cmsImage(media)" autoplay muted loop playsinline preload="metadata" aria-hidden="true" />
</template>
<style scoped>
.public-hero-video{z-index:-2}
</style>
