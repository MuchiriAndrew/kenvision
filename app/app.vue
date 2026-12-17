<script setup lang="ts">
const config=useRuntimeConfig()
const imported=useState<any>('legacy-document',()=>null)
const route=useRoute()
const native=computed(()=>['/','/about','/contact','/services','/corporate','/policies','/schedule'].includes(route.path.replace(/\/$/,'')||'/'))
if(config.public.staging)useHead({meta:[{name:'robots',content:'noindex, nofollow'}]})
useHead(()=>({link:[{rel:'preconnect',href:config.public.payloadUrl}],script:[{type:'application/ld+json',innerHTML:JSON.stringify({'@context':'https://schema.org','@type':'Organization',name:'Kenvision Techniks',url:config.public.siteUrl}).replace(/</g,'\\u003c')}]}))
if(import.meta.client && import.meta.env.PROD && config.public.analyticsDomain)useHead({script:[{defer:true,src:'https://plausible.io/js/script.js','data-domain':String(config.public.analyticsDomain)}]})
</script>
<template><NuxtRouteAnnouncer /><NuxtLayout><div v-if="config.public.staging" class="preview-bar">Staging preview · Content review in progress · <NuxtLink to="/library">Browse imported content</NuxtLink></div><LegacyPage v-if="imported&&!native" :key="imported.path" :document="imported" /><template v-else><NuxtPage /><LegacyPage v-if="imported" :key="imported.path" :document="imported" supplement /></template></NuxtLayout></template>
