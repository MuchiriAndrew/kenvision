import type { ContentPage, PayloadList } from '~/types/content'
export const usePage = (slug: string) => {
 const route=useRoute()
 return useFetch<PayloadList<ContentPage & { layout?:any[]; meta?:any }>>('/api/cms/content-pages',{query:{slug,limit:1,preview:route.query.preview},key:`page-${slug}-${route.query.preview||'live'}`})
}
export const useSiteSettings = () => useFetch<any>('/api/cms/site-settings',{key:'site-settings'})
export const useIntakes = (filters: any = {}) => useFetch<PayloadList<any>>('/api/cms/intakes',{query:filters})
export const useIntake = (slug:string) => useIntakes({slug,limit:1})
export const useCourses = (category?:string) => useFetch<PayloadList<any>>('/api/cms/courses',{query:{category}})
export const cmsImage = (media:any) => {
 if(!media || typeof media!=='object' || !media.url) return ''
 return new URL(media.url,String(useRuntimeConfig().public.payloadUrl)).href
}
export const cmsText = (value:any):string => typeof value==='string'?value:Array.isArray(value)?value.map(cmsText).join(' '):value?String(value.text||'')+cmsText(value.children||value.root?.children||[]):''
export function usePageSeo(page:any) {
 const route=useRoute(),config=useRuntimeConfig(),{data:settings}=useSiteSettings()
 const usual=computed(()=>settings.value?.defaultSeo||{})
 const canonical=computed(()=>new URL(route.path,config.public.siteUrl).href)
 useHead(()=>({link:[{rel:'canonical',href:canonical.value}]}))
 useSeoMeta({title:()=>page.value?.seo?.title||page.value?.meta?.title||page.value?.title||usual.value.title||'Kenvision Techniks',description:()=>page.value?.seo?.description||page.value?.meta?.description||page.value?.summary||usual.value.description,ogTitle:()=>page.value?.seo?.title||page.value?.title,ogDescription:()=>page.value?.seo?.description||page.value?.summary||usual.value.description,ogImage:()=>{const image=page.value?.seo?.image||page.value?.meta?.image||page.value?.hero?.image||usual.value.shareImage;return image?.url?new URL(image.url,config.public.payloadUrl).href:undefined},ogUrl:()=>canonical.value,ogType:'website',twitterCard:'summary_large_image',robots:()=>config.public.staging||route.query.preview?'noindex, nofollow':'index, follow'})
}
