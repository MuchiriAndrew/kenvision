<script setup lang="ts">
const props = defineProps<{ media: any }>()
const originalPoster = computed(() => props.media?.sourceUrl?.endsWith('#asset=hero-poster.jpg'))
const { data: assets } = originalPoster.value ? await useFetch<any>('/api/cms/reference-assets', { key: 'make-reference-assets' }) : { data: ref(null) }
const video = ref<HTMLVideoElement>()
const playing = ref(false)
const reduceMotion = ref(true)
let preference: MediaQueryList | undefined
const updateMotion = () => {
  reduceMotion.value = preference?.matches ?? true
  if (reduceMotion.value) { video.value?.pause(); playing.value = false }
}
onMounted(() => {
  preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  updateMotion()
  preference.addEventListener('change', updateMotion)
})
onBeforeUnmount(() => preference?.removeEventListener('change', updateMotion))
const toggle = async () => {
  if (!video.value) return
  if (playing.value) { video.value.pause(); playing.value = false }
  else { try { await video.value.play(); playing.value = true } catch {} }
}
</script>
<template>
  <CmsImage :media="media" hero class="public-hero-image" />
  <video v-if="assets?.['hero-cctv.mp4'] && !reduceMotion" ref="video" class="public-hero-image public-hero-video" :src="cmsImage(assets['hero-cctv.mp4'])" :poster="cmsImage(media)" autoplay muted loop playsinline preload="metadata" aria-hidden="true" @playing="playing=true" @pause="playing=false" />
  <button v-if="assets?.['hero-cctv.mp4'] && !reduceMotion" type="button" class="hero-video-toggle" :aria-label="playing ? 'Pause background video' : 'Play background video'" :title="playing ? 'Pause video' : 'Play video'" @click="toggle"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path v-if="playing" d="M7 5h4v14H7zm6 0h4v14h-4z"/><path v-else d="m8 5 11 7-11 7z"/></svg></button>
</template>
<style scoped>
.public-hero-video{z-index:-2}
.hero-video-toggle{position:absolute;right:24px;bottom:24px;z-index:1;display:grid;place-items:center;width:44px;height:44px;padding:0;border:1px solid #ffffff65;border-radius:50%;background:#12163a66;color:#fff;backdrop-filter:blur(8px);cursor:pointer;transition:background .15s,border-color .15s}
.hero-video-toggle:hover{background:#12163acc;border-color:#fff}
.hero-video-toggle:focus-visible{outline:3px solid #fff;outline-offset:4px}
@media(max-width:700px){.hero-video-toggle{right:20px;bottom:16px}}
</style>
