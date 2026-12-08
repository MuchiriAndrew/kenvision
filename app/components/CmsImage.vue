<script setup lang="ts">
const props=defineProps<{media:any;hero?:boolean}>()
const rendition=computed(()=>props.media?.sizes?.[props.hero?'hero':'card']||props.media)
const url=computed(()=>cmsImage(rendition.value?.url?rendition.value:props.media))
const candidates=computed(()=>['thumb','card','hero'].map(k=>props.media?.sizes?.[k]).filter(x=>x?.url&&x.width).map(x=>`${cmsImage(x)} ${x.width}w`).join(', '))
</script>
<template><NuxtImg v-if="url" provider="payload" :src="url" :srcset="candidates || undefined" :sizes="hero?'100vw':'100vw sm:50vw lg:400px'" :width="rendition?.width||1600" :height="rendition?.height||900" :style="{objectPosition:`${media?.focalX||50}% ${media?.focalY||50}%`}" :alt="media?.alt||''" :loading="hero?'eager':'lazy'" :fetchpriority="hero?'high':'auto'" /></template>
