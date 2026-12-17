<script setup lang="ts">
const props=defineProps<{document:any; supplement?:boolean}>()
const config=useRuntimeConfig(),doc=computed(()=>props.document)
const media=(file:any)=>file?.url?(file.url.startsWith('http')?file.url:String(config.public.payloadUrl)+file.url):''
const type=computed(()=>({post:'Insights',al_product:'Training catalogue',product:'Training catalogue',tribe_events:'Training event',wpdmpro:'Downloads',page:'Kenvision Techniks'} as Record<string,string>)[doc.value.sourceType]||'Content library')
const plain=(html:string)=>html.replace(/<[^>]*>/g,'').replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#0*39;|&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').trim()
const formatted=computed(()=>{
 let html=String(doc.value.bodyHtml||'')
 if(doc.value.sourceType==='wpdmpro'&&doc.value.downloads?.length)html=html.replace(/<img\b[^>]*>/gi,'')
 // WordPress often used empty headings and paragraphs as layout spacers.
 for(let i=0;i<4;i++)html=html.replace(/<(p|h[1-6]|div|span|strong|em)\b[^>]*>(?:\s|&nbsp;|&#160;|<br\s*\/?>)*<\/\1>/gi,'')
 html=html.replace(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi,(_,body)=>plain(body).length>8&&plain(doc.value.title).toLowerCase().startsWith(plain(body).toLowerCase())?'':`<h2>${body}</h2>`)
 html=html.replace(/<h([2-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi,(_,level,body)=>{
  const images=body.match(/<img\b[^>]*>/gi)||[]
  const text=body.replace(/<img\b[^>]*>/gi,'')
  return images.join('')+(plain(text)?`<h${level}>${text}</h${level}>`:'')
 })
 const sections:Array<{id:string;title:string}>=[]
 html=html.replace(/<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi,(_,level,attrs,body)=>{
  const title=plain(body),id=`content-section-${sections.length+1}`
  if(!title)return ''
  sections.push({id,title});return `<h${level}${attrs.replace(/\s+id="[^"]*"/g,'')} id="${id}">${body}</h${level}>`
 })
 html=html.replace(/<table\b/g,'<div class="legacy-table-scroll" tabindex="0" role="region" aria-label="Scrollable content table"><table').replace(/<\/table>/g,'</table></div>')
 return {html,sections:sections.filter(x=>x.title.length<110).slice(0,12)}
})
const bodyElement=ref<HTMLElement>()
const handleImageError=(event:Event)=>{const image=event.target;if(image instanceof HTMLImageElement)image.hidden=true}
if(!props.supplement){useSeoMeta({title:()=>doc.value.seo?.title||doc.value.title,description:()=>doc.value.seo?.description||doc.value.excerpt||doc.value.title,ogTitle:()=>doc.value.title,ogImage:()=>media(doc.value.featuredImage)});useHead(()=>({link:[{rel:'canonical',href:String(config.public.siteUrl)+doc.value.path}]}))}
</script>
<template>
 <main class="legacy-page" :class="{'legacy-supplement':supplement}">
  <header class="legacy-heading"><div class="kv-wrap"><nav aria-label="Breadcrumb"><NuxtLink to="/">Home</NuxtLink><span>/</span><NuxtLink to="/library">{{type}}</NuxtLink></nav><component :is="supplement?'h2':'h1'">{{doc.title}}</component><p v-if="doc.excerpt">{{doc.excerpt}}</p><p v-if="!doc.published" class="preview-bar">Unpublished content preview</p></div></header>
  <div class="kv-wrap legacy-columns"><article class="legacy-body"><img v-if="doc.featuredImage?.url&&doc.sourceType!=='wpdmpro'" :src="media(doc.featuredImage)" :alt="doc.featuredImage.alt||doc.title" class="legacy-featured"><div ref="bodyElement" class="legacy-copy" @error.capture="handleImageError" v-html="formatted.html" /><section v-if="doc.downloads?.length" class="legacy-downloads"><h2>Downloads</h2><a v-for="file in doc.downloads" :key="file.id" :href="media(file.file)" target="_blank" rel="noopener">{{file.label}} <span aria-hidden="true">↗</span></a></section></article><aside class="legacy-aside"><nav v-if="formatted.sections.length>2" class="legacy-toc" aria-label="On this page"><h2>On this page</h2><a v-for="section in formatted.sections" :key="section.id" :href="`#${section.id}`">{{section.title}}</a></nav><h2>Take the next step</h2><p>Find a current intake or speak with our team for current information.</p><NuxtLink class="kv-btn kv-btn-p" to="/schedule">View current intakes</NuxtLink><NuxtLink class="kv-btn kv-btn-o" to="/contact">Contact our team</NuxtLink><NuxtLink to="/library">Browse the content library →</NuxtLink></aside></div>
 </main>
</template>
<style>
.legacy-heading{background:#f1f3f7;padding:46px 0 42px;border-bottom:1px solid #e0e5ed}.legacy-heading nav{display:flex;gap:12px;font-size:13px;margin-bottom:24px;color:#626b7d}.legacy-heading h1,.legacy-heading h2{max-width:1000px;font-size:clamp(28px,4vw,48px);line-height:1.16;letter-spacing:-.03em;color:#12163a;margin:0}.legacy-heading p{max-width:850px;line-height:1.8;color:#546078;margin-top:18px}.legacy-columns{display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:64px;padding-top:48px;padding-bottom:72px}.legacy-body{min-width:0;line-height:1.85;color:#364152;overflow-wrap:anywhere}.legacy-body h2,.legacy-body h3,.legacy-body h4{color:#12163a;line-height:1.35;margin:30px 0 14px}.legacy-body p,.legacy-body ul,.legacy-body ol{margin-bottom:20px}.legacy-body ul,.legacy-body ol{padding-left:24px}.legacy-body a{color:#2759a0;text-decoration:underline;text-underline-offset:3px}.legacy-body img,.legacy-body video{max-width:100%;height:auto;border-radius:10px}.legacy-featured{width:100%;max-height:450px;object-fit:contain;margin-bottom:28px}.legacy-body iframe{width:100%;aspect-ratio:16/9;border:0}.legacy-body table{border-collapse:collapse;min-width:100%;font-size:14px}.legacy-body td,.legacy-body th{padding:12px;border:1px solid #dce2ea;text-align:left;min-width:100px}.legacy-body th{background:#12163a;color:white}.legacy-table-scroll{overflow-x:auto;margin:24px 0}.legacy-body figure{margin:24px 0}.legacy-aside{align-self:start;position:sticky;top:110px;padding:26px;border:1px solid #e0e5ed;border-radius:14px;display:grid;gap:16px}.legacy-aside h2{font-size:21px}.legacy-aside p{font-size:14px;line-height:1.7;color:#626b7d}.legacy-aside .kv-btn{text-align:center;justify-content:center}.legacy-aside>a:last-child{font-size:14px}.legacy-downloads{margin-top:36px;padding:24px;background:#f1f3f7;border-radius:12px}.legacy-downloads a{display:block;margin:10px 0}.legacy-supplement{border-top:1px solid #e0e5ed}@media(max-width:800px){.legacy-columns{grid-template-columns:1fr;gap:30px;padding-top:28px}.legacy-aside{position:static}.legacy-heading{padding:32px 0}.legacy-body{font-size:15px}}

/* Keep old editor markup within the new site’s typography system. */
.legacy-columns{grid-template-columns:minmax(0,760px) 280px;justify-content:space-between;gap:48px}
.legacy-body{font-size:16px;line-height:1.8}
.legacy-body h1,.legacy-body h2{font-size:27px;line-height:1.3;letter-spacing:-.02em;margin:36px 0 16px;scroll-margin-top:110px}
.legacy-body h3{font-size:21px;line-height:1.4;scroll-margin-top:110px}.legacy-body h4,.legacy-body h5,.legacy-body h6{font-size:18px;line-height:1.5}
.legacy-copy p,.legacy-copy div,.legacy-copy span,.legacy-copy strong,.legacy-copy em{font-size:inherit;line-height:inherit;letter-spacing:inherit}
.legacy-copy p{margin:0 0 20px}.legacy-copy>div.public-DraftStyleDefault-block,.legacy-copy .public-DraftStyleDefault-block{margin-bottom:14px}
.legacy-copy li{margin:7px 0}.legacy-copy li p,.legacy-copy li .public-DraftStyleDefault-block{margin:0}.legacy-copy ul{list-style:disc}.legacy-copy ol{list-style:decimal}
.legacy-copy img{display:block;max-width:100%;width:auto;height:auto;max-height:480px;object-fit:contain;margin:24px auto}.legacy-copy img[hidden]{display:none}.legacy-copy .alignleft,.legacy-copy .alignright{float:none}
.legacy-copy blockquote{margin:28px 0;padding:20px 26px;border-left:3px solid #343fa1;background:#f5f6fb}.legacy-copy figcaption{font-size:13px;color:#647089;text-align:center;margin-top:10px}
.legacy-copy .legacy-table-scroll{max-width:100%;border-radius:8px;border:1px solid #dce2ea}.legacy-copy table{margin:0}.legacy-copy tbody tr:nth-child(even){background:#f5f7fa}
.legacy-source-details{margin-top:40px;padding:24px;background:#f5f6fa;border:1px solid #e0e5ed;border-radius:12px}.legacy-source-details h2{margin-top:0}.legacy-source-details dl{display:grid;grid-template-columns:minmax(110px,1fr) 2fr;gap:0;margin:0 0 18px}.legacy-source-details dt,.legacy-source-details dd{margin:0;padding:10px 0;border-bottom:1px solid #e0e5ed;font-size:14px}.legacy-source-details dt{font-weight:600}.legacy-source-details p{font-size:14px;margin-bottom:0;color:#626b7d}
.legacy-toc{display:grid;gap:10px;border-bottom:1px solid #e0e5ed;padding-bottom:22px;margin-bottom:6px}.legacy-toc h2{margin-bottom:4px}.legacy-toc a{font-size:13px;line-height:1.5;color:#52617a;text-decoration:none}.legacy-toc a:hover{color:#343fa1;text-decoration:underline}.legacy-aside{max-height:calc(100vh - 130px);overflow:auto}.legacy-aside h2{font-size:19px;margin:0}.legacy-downloads a{padding:16px;background:white;border:1px solid #dce2ea;border-radius:8px;font-weight:600;overflow-wrap:anywhere}
@media(max-width:800px){.legacy-columns{grid-template-columns:1fr;gap:28px}.legacy-body h2{font-size:24px}.legacy-body h3{font-size:20px}.legacy-aside{max-height:none}.legacy-heading h1{font-size:32px}.legacy-source-details{padding:18px}.legacy-source-details dl{grid-template-columns:1fr}.legacy-source-details dt{border:0;padding-bottom:0}.legacy-source-details dd{padding-top:3px}.legacy-toc{display:none}}
</style>
