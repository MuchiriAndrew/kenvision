export default defineNuxtRouteMiddleware(async(to)=>{
 const current=useState<any>('legacy-document',()=>null);current.value=null
 if(/^\/(?:api|_nuxt|portal|apply|login|set-password|payment|confirmation|verify|library)(?:\/|$)/.test(to.path))return
 const key=to.query.legacyPreview
 const doc=await $fetch<any>('/api/legacy',{query:{path:to.path,...(typeof key==='string'?{preview:key}:{})}})
 if(doc?.redirectTo&&doc.redirectTo!==to.path)return navigateTo(doc.redirectTo,{redirectCode:301})
 current.value=doc
})
