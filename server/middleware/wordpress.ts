/** Preserve query permalinks and original media URLs without executing WordPress/plugin code. */
export default defineEventHandler(async(event)=>{
 const url=getRequestURL(event),path=url.pathname
 if(event.method!=='GET'&&event.method!=='HEAD')return
 const id=['p','page_id','attachment_id','wpdmdl'].map(key=>url.searchParams.get(key)).find(x=>x&&/^\d{1,10}$/.test(x))
 const isUpload=/^\/(?:kenwp\/|new\/|old_website\/)?wp-content\/uploads\//.test(path)
 if(!id&&!isUpload)return
 try{
  if(id){const doc=await findLegacy(event,'sourceId',id);if(doc){
   if(url.searchParams.has('wpdmdl')){const file=doc.downloads?.[0]?.file;if(file?.url)return sendRedirect(event,file.url.startsWith('/')?`${useRuntimeConfig(event).public.payloadUrl}${file.url}`:file.url,302)}
   return sendRedirect(event,doc.path,301)
  }
  const params=new URLSearchParams({'where[sourceId][equals]':id,limit:'1',depth:'1'}),asset=(await publicCms(event,`/api/legacy-assets?${params}`)).docs?.[0]?.file
  if(asset?.url)return sendRedirect(event,asset.url.startsWith('/')?`${useRuntimeConfig(event).public.payloadUrl}${asset.url}`:asset.url,302)
  throw createError({statusCode:404,statusMessage:'Original content not found'})
  }
  if(isUpload){
   const params=new URLSearchParams({'where[path][equals]':decodeURIComponent(path),limit:'1',depth:'1'}),result=await publicCms(event,`/api/legacy-assets?${params}`),file=result.docs?.[0]?.file
   if(file?.url)return sendRedirect(event,file.url.startsWith('/')?`${useRuntimeConfig(event).public.payloadUrl}${file.url}`:file.url,302)
   throw createError({statusCode:404,statusMessage:'Original file not found'})
  }
 }catch(e:any){if(e.statusCode===404)throw e;throw createError({statusCode:503,statusMessage:'Original content is temporarily unavailable'})}
})
