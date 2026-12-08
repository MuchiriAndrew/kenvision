import type { H3Event } from 'h3'
const cache = new Map<string,{expires:number;value:any}>()
export const clearPublicCms = () => cache.clear()
export async function publicCms(event:H3Event,path:string,preview=false):Promise<any> {
 const url=payloadOrigin(event)+path
 if(!preview){const found=cache.get(url);if(found&&found.expires>Date.now())return found.value}
 const headers:Record<string,string>={accept:'application/json'}
 if(preview) headers['x-kenvision-preview']=String(useRuntimeConfig(event).payloadPreviewSecret)
 const value=await $fetch<any>(url,{headers})
 if(!preview){if(cache.size>1000)cache.clear();cache.set(url,{expires:Date.now()+300000,value})}
 return value
}
