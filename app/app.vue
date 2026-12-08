<script setup lang="ts">
const config=useRuntimeConfig()
useHead(()=>({link:[{rel:'preconnect',href:config.public.payloadUrl}],script:[{type:'application/ld+json',innerHTML:JSON.stringify({'@context':'https://schema.org','@type':'Organization',name:'Kenvision Techniks',url:config.public.siteUrl}).replace(/</g,'\\u003c')}]}))
if(import.meta.client && import.meta.env.PROD && config.public.analyticsDomain)useHead({script:[{defer:true,src:'https://plausible.io/js/script.js','data-domain':String(config.public.analyticsDomain)}]})
</script>
<template><NuxtRouteAnnouncer /><NuxtLayout><NuxtPage /></NuxtLayout></template>
