<script setup lang="ts">
const props=defineProps<{slug:string}>()
const {data,error}=await usePage(props.slug)
const page=computed(()=>data.value?.docs?.[0])
if(error.value) throw createError({statusCode:503,statusMessage:'Content is temporarily unavailable'})
if(!page.value) throw createError({statusCode:404,statusMessage:'Page not found'})
usePageSeo(page)
const faqs=computed(()=>(page.value?.sections||[]).filter((b:any)=>b.blockType==='faq'&&!b.hidden).flatMap((b:any)=>b.items||[]))
useHead(()=>({script:faqs.value.length?[{type:'application/ld+json',innerHTML:JSON.stringify({'@context':'https://schema.org','@type':'FAQPage',mainEntity:faqs.value.map((x:any)=>({'@type':'Question',name:x.question,acceptedAnswer:{'@type':'Answer',text:cmsText(x.answer)}}))}).replace(/</g,'\\u003c')}]:[]}))
</script>
<template><main v-if="page"><div v-if="$route.query.preview" class="preview-bar">Draft preview — unpublished changes</div><BlocksBlockRenderer :blocks="page.layout?.length?page.layout:page.sections||[]" /><template v-if="!page.layout?.length && !page.sections?.length"><section class="public-hero"><div class="kv-wrap"><h1>{{page.hero?.heading||page.title}}</h1><p>{{page.hero?.body||page.summary}}</p></div></section></template></main></template>
